import { CameraDto } from '../types';
import { X, Maximize2, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { cameraApi } from '../services/api';

interface PreviewModalProps {
  camera: CameraDto | null;
  onClose: () => void;
}

export function PreviewModal({ camera, onClose }: PreviewModalProps) {
  const [isMuted, setIsMuted] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (camera && camera.id) {
      // According to doc, frontend might direct use previewUrl from list if available, 
      // OR fetch it. Doc says "4.1 Get Preview URL".
      // Let's assume we fetch it to be safe or if token expires etc.
      cameraApi.getPreviewUrl(camera.id).then(res => {
        setPreviewUrl(res.previewUrl);
      }).catch(err => {
        console.error("Failed to get preview url", err);
      });
    } else {
      setPreviewUrl(null);
    }
  }, [camera]);

  if (!camera) return null;

  return (
    <AnimatePresence>
      {camera && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] glass-card shadow-2xl z-50"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div>
                <h2 className="m-0 text-gray-100">{camera.name}</h2>
                <p className="text-sm text-gray-400 m-0 mt-1">{camera.locationTag}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMuted(!isMuted)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  title={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? (
                    <VolumeX className="w-5 h-5 text-gray-400" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-gray-400" />
                  )}
                </button>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
            </div>

            <div className="aspect-video bg-black/50 relative">
              {previewUrl ? (
                // Using iframe for compatibility with various stream types/players provided by go2rtc/backend
                // or video tag if HLS. Doc says "frontend can directly use previewUrl".
                // Assuming simple video tag or iframe. Let's use iframe as it's safer for external players.
                // But wait, "4.1 ... Frontend ca directly use previewUrl for playback (FLV/HLS/WebRTC)".
                // If it's HLS, we need hls.js. If WebRTC, we need webrtc logic.
                // Simplest MVP: Native <video> for HLS (Safari) or assume backend returns a player page.
                // "Directly use previewUrl for playback" usually implies it's a stream URL.
                // For MVP, let's try a video tag.
                <video
                  src={previewUrl}
                  controls
                  autoPlay
                  muted={isMuted}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-gray-400 m-0">Loading stream...</p>
                  </div>
                </div>
              )}

              <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-black/60 backdrop-blur-sm rounded-lg border border-rose-500/30 shadow-lg shadow-rose-500/20">
                <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse shadow-lg shadow-rose-500/50" />
                <span className="text-xs text-white uppercase tracking-wider">Live</span>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between bg-black/20">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${previewUrl ? 'bg-emerald-500' : 'bg-yellow-500'}`} />
                  <span className="text-sm text-gray-400">{previewUrl ? 'Connected' : 'Connecting...'}</span>
                </div>
              </div>
              <button
                onClick={onClose}
                className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 transition-all text-sm font-medium"
              >
                Close Preview
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}