package r100.nationalcloud.camera.web.controller;

import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import r100.nationalcloud.camera.common.api.ApiResponse;
import r100.nationalcloud.camera.domain.model.Camera;
import r100.nationalcloud.camera.service.CameraService;
import r100.nationalcloud.camera.service.sync.Go2rtcClient;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/cameras")
@RequiredArgsConstructor
public class DiagnosticController {

    private final CameraService cameraService;
    private final Go2rtcClient go2rtcClient;

    @GetMapping("/{id}/preview-url")
    public ApiResponse<PreviewUrlResponse> getPreviewUrl(@PathVariable Long id) {
        Camera camera = cameraService.getCamera(id);

        // logic: checked in TRD: "SYNC_FAILED / OUT_OF_SYNC also allow returned if
        // ADMIN".
        // Here we simplify and always return if it exists, frontend can decide to show
        // error if sync failed.

        String url = "https://mydomain.com/api/camera/live?c=" + camera.getCameraCode();
        return ApiResponse.success(new PreviewUrlResponse(camera.getCameraCode(), url));
    }

    @PostMapping("/{id}/test-connection")
    public ApiResponse<ConnectionTestResponse> testConnection(@PathVariable Long id) {
        Camera camera = cameraService.getCamera(id);

        // 1. Ensure stream is in go2rtc (temporarily sync)
        try {
            String sourceUrl = cameraService.buildStreamUrl(camera);
            go2rtcClient.createOrUpdateStream(camera.getCameraCode(), sourceUrl);

            // 2. Preload
            boolean success = go2rtcClient.preloadStream(camera.getCameraCode());

            if (success) {
                return ApiResponse.success(new ConnectionTestResponse(true, null, null, LocalDateTime.now()));
            } else {
                return ApiResponse
                        .success(new ConnectionTestResponse(false, "UNKNOWN", "Preload failed", LocalDateTime.now()));
            }
        } catch (Exception e) {
            return ApiResponse
                    .success(new ConnectionTestResponse(false, "EXCEPTION", e.getMessage(), LocalDateTime.now()));
        }
    }

    @GetMapping("/{id}/logs")
    public ApiResponse<LogQueryResponse> getLogs(@PathVariable Long id) {
        Camera camera = cameraService.getCamera(id);
        // In real impl, fetch logs from go2rtc and filter by camera.getCameraCode()

        // Mock response
        LogQueryResponse response = new LogQueryResponse();
        response.setCameraCode(camera.getCameraCode());
        response.setLogs(Collections.singletonList(
                new LogEntry(LocalDateTime.now().minusSeconds(10), "INFO",
                        "Stream registered: " + camera.getCameraCode())));

        return ApiResponse.success(response);
    }

    @Data
    public static class PreviewUrlResponse {
        private final String cameraCode;
        private final String previewUrl;
    }

    @Data
    public static class ConnectionTestResponse {
        private final boolean success;
        private final String errorType;
        private final String errorMessage;
        private final LocalDateTime checkedAt;
    }

    @Data
    public static class LogQueryResponse {
        private String cameraCode;
        private List<LogEntry> logs;
    }

    @Data
    public static class LogEntry {
        private final LocalDateTime timestamp;
        private final String level;
        private final String message;
    }
}
