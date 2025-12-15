package r100.nationalcloud.camera.web.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;
import r100.nationalcloud.camera.common.api.ApiResponse;
import r100.nationalcloud.camera.domain.model.Camera;
import r100.nationalcloud.camera.service.CameraService;
import r100.nationalcloud.camera.web.dto.CameraDto;
import r100.nationalcloud.camera.web.mapper.CameraMapper;

@RestController
@RequestMapping("/api/cameras")
@RequiredArgsConstructor
public class CameraController {

    private final CameraService cameraService;
    private final CameraMapper cameraMapper;

    @PostMapping
    public ApiResponse<CameraDto> createCamera(@RequestBody @Valid CameraDto dto) {
        Camera camera = cameraMapper.toEntity(dto);
        Camera saved = cameraService.createCamera(camera);
        return ApiResponse.success(cameraMapper.toDto(saved));
    }

    @PutMapping("/{id}")
    public ApiResponse<CameraDto> updateCamera(@PathVariable Long id, @RequestBody @Valid CameraDto dto) {
        Camera camera = cameraMapper.toEntity(dto);
        Camera updated = cameraService.updateCamera(id, camera);
        return ApiResponse.success(cameraMapper.toDto(updated));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteCamera(@PathVariable Long id) {
        cameraService.deleteCamera(id);
        return ApiResponse.success();
    }

    @PatchMapping("/{id}/enable")
    public ApiResponse<Void> toggleEnable(@PathVariable Long id, @RequestBody EnableRequest request) {
        cameraService.toggleEnable(id, request.enabled);
        return ApiResponse.success();
    }

    @GetMapping("/{id}")
    public ApiResponse<CameraDto> getCamera(@PathVariable Long id) {
        Camera camera = cameraService.getCamera(id);
        return ApiResponse.success(cameraMapper.toDto(camera));
    }

    @GetMapping
    public ApiResponse<Page<CameraDto>> listCameras(@PageableDefault(size = 20) Pageable pageable) {
        Page<Camera> page = cameraService.listCameras(pageable);
        return ApiResponse.success(page.map(cameraMapper::toDto));
    }

    public record EnableRequest(boolean enabled) {
    }
}
