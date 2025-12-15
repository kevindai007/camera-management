package r100.nationalcloud.camera.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import r100.nationalcloud.camera.domain.model.Camera;

public interface CameraService {
    Camera createCamera(Camera camera);

    Camera updateCamera(Long id, Camera camera);

    void deleteCamera(Long id);

    void toggleEnable(Long id, boolean enabled);

    Camera getCamera(Long id);

    Page<Camera> listCameras(Pageable pageable);

    String buildStreamUrl(Camera camera);
}
