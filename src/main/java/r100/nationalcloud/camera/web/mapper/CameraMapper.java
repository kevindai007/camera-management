package r100.nationalcloud.camera.web.mapper;

import org.mapstruct.*;
import r100.nationalcloud.camera.domain.model.Camera;
import r100.nationalcloud.camera.web.dto.CameraDto;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface CameraMapper {

    // Map raw password from DTO's simple config into entity's passwordCipher;
    // service layer will handle encryption as needed.
    @Mapping(target = "protocol", source = "simpleConfig.protocol")
    @Mapping(target = "host", source = "simpleConfig.host")
    @Mapping(target = "port", source = "simpleConfig.port")
    @Mapping(target = "username", source = "simpleConfig.username")
    @Mapping(target = "passwordCipher", source = "simpleConfig.password") // Note: Service will encrypt this. Mapper
                                                                          // passes raw.
    @Mapping(target = "path", source = "simpleConfig.path")
    @Mapping(target = "queryString", source = "simpleConfig.queryString")
    @Mapping(target = "rawUrlTemplate", source = "advancedConfig.rawUrlTemplate")
    Camera toEntity(CameraDto dto);

    @InheritInverseConfiguration
    @Mapping(target = "simpleConfig.password", constant = "******") // Mask password
    CameraDto toDto(Camera entity);

    @AfterMapping
    default void mapSpecificConfig(Camera entity, @MappingTarget CameraDto dto) {
        if (entity.getConfigMode() == Camera.ConfigMode.SIMPLE) {
            dto.setAdvancedConfig(null);
        } else {
            dto.setSimpleConfig(null);
        }
    }
}
