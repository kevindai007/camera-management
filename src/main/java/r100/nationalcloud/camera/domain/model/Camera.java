package r100.nationalcloud.camera.domain.model;

import jakarta.persistence.*;
import lombok.Data;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "camera")
@EntityListeners(AuditingEntityListener.class)
public class Camera {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "camera_code", nullable = false, unique = true, length = 64)
    private String cameraCode;

    @Column(nullable = false)
    private String name;

    @Column(name = "location_tag")
    private String locationTag;

    @Column(name = "config_mode", nullable = false, length = 16)
    @Enumerated(EnumType.STRING)
    private ConfigMode configMode;

    // SIMPLE Mode Fields
    @Column(length = 32)
    private String protocol;

    private String host;
    private Integer port;
    private String username;

    @Column(name = "password_cipher", columnDefinition = "TEXT")
    private String passwordCipher;

    @Column(length = 512)
    private String path;

    @Column(name = "query_string", length = 512)
    private String queryString;

    // ADVANCED Mode Fields
    @Column(name = "raw_url_template", columnDefinition = "TEXT")
    private String rawUrlTemplate;

    @Column(nullable = false)
    private Boolean enabled = true;

    // Sync Status
    @Column(name = "sync_status", nullable = false, length = 32)
    @Enumerated(EnumType.STRING)
    private SyncStatus syncStatus = SyncStatus.PENDING_SYNC;

    @Column(name = "last_sync_time")
    private LocalDateTime lastSyncTime;

    @Column(name = "last_sync_error", columnDefinition = "TEXT")
    private String lastSyncError;

    // Health Status
    @Column(name = "last_health_status", length = 32)
    private String lastHealthStatus;

    @Column(name = "last_health_error_code", length = 64)
    private String lastHealthErrorCode;

    @Column(name = "last_health_error_msg", columnDefinition = "TEXT")
    private String lastHealthErrorMsg;

    // Auditing
    @Column(name = "created_by", nullable = false)
    private String createdBy = "system"; // Default for V1

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_by")
    private String updatedBy;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public enum ConfigMode {
        SIMPLE, ADVANCED
    }

    public enum SyncStatus {
        PENDING_SYNC, IN_SYNC, OUT_OF_SYNC, SYNC_FAILED
    }
}
