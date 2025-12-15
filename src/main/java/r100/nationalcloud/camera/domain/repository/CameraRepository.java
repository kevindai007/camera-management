package r100.nationalcloud.camera.domain.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import r100.nationalcloud.camera.domain.model.Camera;

import java.util.Optional;

public interface CameraRepository extends JpaRepository<Camera, Long> {
    Optional<Camera> findByCameraCode(String cameraCode);

    boolean existsByCameraCode(String cameraCode);
}
