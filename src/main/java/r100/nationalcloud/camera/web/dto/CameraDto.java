package r100.nationalcloud.camera.web.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import r100.nationalcloud.camera.domain.model.Camera;

import java.time.LocalDateTime;

@Data
@JsonInclude(JsonInclude.Include.NON_NULL)
public class CameraDto {

    private Long id;

    @NotBlank(message = "Camera Code is required")
    private String cameraCode;

    @NotBlank(message = "Name is required")
    private String name;

    private String locationTag;

    @NotNull(message = "Config Mode is required")
    private Camera.ConfigMode configMode;

    private SimpleConfigDto simpleConfig;
    private AdvancedConfigDto advancedConfig;

    private Boolean enabled;
    private Camera.SyncStatus syncStatus;
    private LocalDateTime lastSyncTime;
    private String lastSyncError;
    private String lastHealthStatus;
    private String lastHealthErrorCode;

    private String previewUrl; // For convenience in list/detail

    @Data
    public static class SimpleConfigDto {
        private String protocol;
        private String host;
        private Integer port;
        private String username;
        private String password; // Plain text input, masked output
        private String path;
        private String queryString;
    }

    @Data
    public static class AdvancedConfigDto {
        private String rawUrlTemplate;
    }

    // Methods removed. Use CameraMapper.
}
