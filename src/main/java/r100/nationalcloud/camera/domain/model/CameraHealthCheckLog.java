package r100.nationalcloud.camera.domain.model;

import jakarta.persistence.*;
import lombok.Data;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "camera_health_check_log")
@EntityListeners(AuditingEntityListener.class)
public class CameraHealthCheckLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "camera_id", nullable = false)
    private Long cameraId;

    @Column(name = "camera_code")
    private String cameraCode;

    @Column(name = "check_type", nullable = false, length = 16)
    @Enumerated(EnumType.STRING)
    private CheckType checkType;

    @Column(nullable = false, length = 16)
    @Enumerated(EnumType.STRING)
    private Result result;

    @Column(name = "error_type", length = 32)
    private String errorType;

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public enum CheckType {
        MANUAL, AUTO
    }

    public enum Result {
        SUCCESS, FAILED
    }
}
