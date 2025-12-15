package r100.nationalcloud.camera.service.sync;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import r100.nationalcloud.camera.domain.model.Camera;
import r100.nationalcloud.camera.domain.repository.CameraRepository;
import r100.nationalcloud.camera.service.CameraService;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class StreamSyncService {

    private final CameraRepository cameraRepository;
    private final Go2rtcClient go2rtcClient;
    private final CameraService cameraService;

    // Run every 5 minutes (300000 ms)
    @Scheduled(fixedDelay = 300000)
    @Transactional
    public void reconcile() {
        log.info("Starting periodic go2rtc reconciliation...");

        // 1. Get source of truth
        List<Camera> enabledCameras = cameraRepository.findAll().stream()
                .filter(Camera::getEnabled)
                .collect(Collectors.toList());

        Set<String> dbStreamNames = enabledCameras.stream()
                .map(Camera::getCameraCode)
                .collect(Collectors.toSet());

        // 2. Get current state from go2rtc
        Map<String, Object> remoteStreams = go2rtcClient.getStreams();
        if (remoteStreams == null) {
            log.error("Failed to fetch streams from go2rtc. Aborting reconciliation.");
            return;
        }

        // 3. Diff
        // To Add/Update: Present in DB
        // To Delete: Present in Go2rtc but NOT in DB

        // Handling Updates: For V1, we simply ensure it exists.
        // Deep comparison of URL is harder if go2rtc masks it.
        // We will just createOrUpdate every enabled stream to be safe or optimize
        // later.
        // Optimization: For now, we only createOrUpdate if we suspect it's missing or
        // effectively force sync.

        // Let's implement the logic:
        // A. Ensure all enabledCameras exist in go2rtc
        for (Camera cam : enabledCameras) {
            try {
                String url = cameraService.buildStreamUrl(cam);
                go2rtcClient.createOrUpdateStream(cam.getCameraCode(), url);

                if (cam.getSyncStatus() != Camera.SyncStatus.IN_SYNC) {
                    cam.setSyncStatus(Camera.SyncStatus.IN_SYNC);
                    cam.setLastSyncTime(LocalDateTime.now());
                    cam.setLastSyncError(null);
                    cameraRepository.save(cam);
                }
            } catch (Exception e) {
                log.error("Failed to sync camera {} during reconcile", cam.getCameraCode(), e);
                cam.setSyncStatus(Camera.SyncStatus.SYNC_FAILED);
                cam.setLastSyncError(e.getMessage());
                cameraRepository.save(cam);
            }
        }

        // B. Delete streams in go2rtc that are NOT in DB (or disabled)
        Set<String> streamsToDelete = new HashSet<>(remoteStreams.keySet());
        streamsToDelete.removeAll(dbStreamNames);

        // Protection: If deleting > 30% of total managed streams, abort delete (unless
        // total is small)
        int totalManaged = enabledCameras.size();
        if (totalManaged > 10 && streamsToDelete.size() > totalManaged * 0.3) {
            log.warn(
                    "Reconciliation delete aborted! Attempting to delete {} streams which is > 30% of {} enabled cameras.",
                    streamsToDelete.size(), totalManaged);
            return;
        }

        for (String streamName : streamsToDelete) {
            // We need to verify if this stream is indeed managed by us (e.g. strict prefix
            // or check if it exists in DB as disabled)
            // For now, we assume ALL streams in go2rtc are managed by this app.
            // But we should check if it corresponds to a DISABLED camera in our DB.
            // If it's a stream that is totally unknown to DB, we might want to keep it or
            // delete it?
            // PRD says: "Start Sync (Diff Sync): ... delete streams."

            // Check if it is a camera code we know about?
            // Optional: for V1 we delete it.
            log.info("Deleting orphaned stream from go2rtc: {}", streamName);
            go2rtcClient.deleteStream(streamName);
        }

        log.info("Reconciliation complete.");
    }
}
