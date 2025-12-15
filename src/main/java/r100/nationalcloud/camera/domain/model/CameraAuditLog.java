package r100.nationalcloud.camera.domain.model;

import jakarta.persistence.*;
import lombok.Data;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "camera_audit_log")
@EntityListeners(AuditingEntityListener.class)
public class CameraAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "camera_id", nullable = false)
    private Long cameraId;

    @Column(name = "camera_code")
    private String cameraCode;

    @Column(name = "operation_type", nullable = false, length = 32)
    @Enumerated(EnumType.STRING)
    private OperationType operationType;

    @Column(name = "operator_id")
    private String operatorId;

    @Column(name = "operator_name")
    private String operatorName;

    @Column(name = "operation_detail", columnDefinition = "TEXT") // Simplified JSONB to TEXT for V1
    private String operationDetail;

    @CreatedDate
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public enum OperationType {
        CREATE, UPDATE, DELETE, DISABLE, ENABLE, HEALTH_CHECK, LOG_VIEW
    }
}
