package r100.nationalcloud.camera.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.util.StringUtils;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.Arrays;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final Environment environment;

    public CorsConfig(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // Path pattern can be customized via properties if needed
        String pathPattern = environment.getProperty("app.cors.path-pattern", "/api/**");
        boolean allowCredentials = Boolean.parseBoolean(environment.getProperty("app.cors.allow-credentials", "false"));
        long maxAge = Long.parseLong(environment.getProperty("app.cors.max-age", "3600"));

        var reg = registry.addMapping(pathPattern)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .maxAge(maxAge)
                .allowCredentials(allowCredentials);

        boolean isProd = Arrays.asList(environment.getActiveProfiles()).contains("prod");
        if (isProd) {
            // In production, only allow explicitly configured origins
            String originsCsv = environment.getProperty("app.cors.allowed-origins", "");
            if (StringUtils.hasText(originsCsv)) {
                String[] origins = Arrays.stream(originsCsv.split(","))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toArray(String[]::new);
                if (origins.length > 0) {
                    reg.allowedOrigins(origins);
                }
            }
        } else {
            // Development: allow common local origins (both IPv4 and IPv6 localhost)
            reg.allowedOriginPatterns(
                    "http://localhost:*",
                    "http://127.0.0.1:*",
                    "http://[::1]:*"
            );
        }
    }
}

