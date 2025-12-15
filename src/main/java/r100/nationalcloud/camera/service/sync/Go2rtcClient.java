package r100.nationalcloud.camera.service.sync;

import java.util.Map;

public interface Go2rtcClient {

    /**
     * Create or update a stream in go2rtc.
     * 
     * @param streamName The name of the stream (cameraCode).
     * @param sourceUrl  The source URL (RTSP/HTTP etc).
     */
    void createOrUpdateStream(String streamName, String sourceUrl);

    /**
     * Delete a stream from go2rtc.
     * 
     * @param streamName The name of the stream (cameraCode).
     */
    void deleteStream(String streamName);

    /**
     * Get all streams from go2rtc.
     * 
     * @return Map of streamName -> config object (or raw json).
     */
    Map<String, Object> getStreams();

    /**
     * Preload stream for health check.
     * 
     * @param streamName stream name
     * @return true if successful
     */
    boolean preloadStream(String streamName);
}
