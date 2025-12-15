package r100.nationalcloud.camera.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import r100.nationalcloud.camera.common.util.CryptoUtil;
import r100.nationalcloud.camera.domain.model.Camera;
import r100.nationalcloud.camera.domain.repository.CameraRepository;
import r100.nationalcloud.camera.service.CameraService;
import r100.nationalcloud.camera.service.sync.Go2rtcClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class CameraServiceImpl implements CameraService {

    private final CameraRepository cameraRepository;
    private final Go2rtcClient go2rtcClient;

    @Override
    @Transactional
    public Camera createCamera(Camera camera) {
        if (cameraRepository.existsByCameraCode(camera.getCameraCode())) {
            throw new IllegalArgumentException("Camera code already exists: " + camera.getCameraCode());
        }

        // Encrypt password if present
        if (StringUtils.hasText(camera.getPasswordCipher())) {
            // Assume the input DTO passed the raw password in 'passwordCipher' field
            // temporarily or handled before.
            // But usually we get a DTO. Here assuming 'camera' entity is passed with raw
            // password in passwordCipher for convenience of this internal method
            // OR we should be careful. Let's assume the caller sets the raw password in
            // 'passwordCipher' and we encrypt it here.
            String rawPass = camera.getPasswordCipher();
            camera.setPasswordCipher(CryptoUtil.encrypt(rawPass));
        }

        camera.setSyncStatus(Camera.SyncStatus.PENDING_SYNC);
        Camera saved = cameraRepository.save(camera);

        syncToGo2rtc(saved);

        return cameraRepository.save(saved);
    }

    @Override
    @Transactional
    public Camera updateCamera(Long id, Camera updatedCamera) {
        Camera existing = cameraRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Camera not found: " + id));

        // Update fields
        existing.setName(updatedCamera.getName());
        existing.setLocationTag(updatedCamera.getLocationTag());
        existing.setConfigMode(updatedCamera.getConfigMode());
        existing.setEnabled(updatedCamera.getEnabled());

        // Update config fields based on mode
        existing.setProtocol(updatedCamera.getProtocol());
        existing.setHost(updatedCamera.getHost());
        existing.setPort(updatedCamera.getPort());
        existing.setUsername(updatedCamera.getUsername());
        existing.setPath(updatedCamera.getPath());
        existing.setQueryString(updatedCamera.getQueryString());
        existing.setRawUrlTemplate(updatedCamera.getRawUrlTemplate());

        if (StringUtils.hasText(updatedCamera.getPasswordCipher())) {
            // If new password provided
            existing.setPasswordCipher(CryptoUtil.encrypt(updatedCamera.getPasswordCipher()));
        }

        existing.setSyncStatus(Camera.SyncStatus.PENDING_SYNC);
        Camera saved = cameraRepository.save(existing);

        syncToGo2rtc(saved);

        return cameraRepository.save(saved);
    }

    @Override
    @Transactional
    public void deleteCamera(Long id) {
        Camera camera = cameraRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Camera not found: " + id));

        go2rtcClient.deleteStream(camera.getCameraCode());
        cameraRepository.delete(camera);
    }

    @Override
    @Transactional
    public void toggleEnable(Long id, boolean enabled) {
        Camera camera = cameraRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Camera not found: " + id));

        camera.setEnabled(enabled);
        if (enabled) {
            syncToGo2rtc(camera);
        } else {
            go2rtcClient.deleteStream(camera.getCameraCode());
            // We usually don't mark as SYNC_FAILED if disabled, but we can set
            // IN_SYNC/OUT_OF_SYNC logic.
            // For now, if disabled, we assume it's removed from go2rtc.
        }
        cameraRepository.save(camera);
    }

    @Override
    public Camera getCamera(Long id) {
        return cameraRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Camera not found: " + id));
    }

    @Override
    public Page<Camera> listCameras(Pageable pageable) {
        return cameraRepository.findAll(pageable);
    }

    @Override
    public String buildStreamUrl(Camera camera) {
        if (camera.getConfigMode() == Camera.ConfigMode.ADVANCED) {
            String url = camera.getRawUrlTemplate();
            if (url != null && url.contains("{password}")) {
                String rawPass = decryptPassword(camera);
                url = url.replace("{password}", rawPass != null ? rawPass : "");
            }
            return url;
        } else {
            // SIMPLE mode
            // {protocol}://{username}:{password}@{host}:{port}{path}{?query_string}
            StringBuilder sb = new StringBuilder();
            sb.append(camera.getProtocol()).append("://");

            if (StringUtils.hasText(camera.getUsername())) {
                sb.append(URLEncoder.encode(camera.getUsername(), StandardCharsets.UTF_8));
                String rawPass = decryptPassword(camera);
                if (StringUtils.hasText(rawPass)) {
                    sb.append(":").append(URLEncoder.encode(rawPass, StandardCharsets.UTF_8));
                }
                sb.append("@");
            }

            sb.append(camera.getHost());
            if (camera.getPort() != null) {
                sb.append(":").append(camera.getPort());
            }

            sb.append(camera.getPath());

            if (StringUtils.hasText(camera.getQueryString())) {
                sb.append("?").append(camera.getQueryString());
            }

            return sb.toString();
        }
    }

    private void syncToGo2rtc(Camera camera) {
        if (!camera.getEnabled()) {
            return;
        }
        try {
            String url = buildStreamUrl(camera);
            go2rtcClient.createOrUpdateStream(camera.getCameraCode(), url);
            camera.setSyncStatus(Camera.SyncStatus.IN_SYNC);
            camera.setLastSyncTime(LocalDateTime.now());
            camera.setLastSyncError(null);
        } catch (Exception e) {
            log.error("Failed to sync camera {} to go2rtc", camera.getCameraCode(), e);
            camera.setSyncStatus(Camera.SyncStatus.SYNC_FAILED);
            camera.setLastSyncError(e.getMessage());
        }
    }

    private String decryptPassword(Camera camera) {
        String cipher = camera.getPasswordCipher();
        if (!StringUtils.hasText(cipher)) {
            return null;
        }
        try {
            return CryptoUtil.decrypt(cipher);
        } catch (Exception e) {
            log.warn("Failed to decrypt password for camera {}. Treating as raw password.", camera.getCameraCode());
            return cipher;
        }
    }
}
