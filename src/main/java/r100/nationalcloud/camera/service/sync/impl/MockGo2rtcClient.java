package r100.nationalcloud.camera.service.sync.impl;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import r100.nationalcloud.camera.service.sync.Go2rtcClient;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@ConditionalOnProperty(name = "app.go2rtc.mock", havingValue = "true", matchIfMissing = true)
public class MockGo2rtcClient implements Go2rtcClient {

    private final Map<String, String> mockStreams = new ConcurrentHashMap<>();

    @Override
    public void createOrUpdateStream(String streamName, String sourceUrl) {
        log.info("[MockGo2rtc] Creating/Updating stream: {} -> {}", streamName, sourceUrl);
        mockStreams.put(streamName, sourceUrl);
    }

    @Override
    public void deleteStream(String streamName) {
        log.info("[MockGo2rtc] Deleting stream: {}", streamName);
        mockStreams.remove(streamName);
    }

    @Override
    public Map<String, Object> getStreams() {
        log.info("[MockGo2rtc] Getting all streams (size: {})", mockStreams.size());
        return new HashMap<>(mockStreams);
    }

    @Override
    public boolean preloadStream(String streamName) {
        log.info("[MockGo2rtc] Preloading stream: {}", streamName);
        if (mockStreams.containsKey(streamName)) {
            // Simulate random failure logic if needed, for now always success if exists
            return true;
        }
        return false;
    }
}
