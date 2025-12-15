import { LogEntry } from '../types';
import { X, AlertCircle, AlertTriangle, Info, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface LogViewerProps {
  isOpen: boolean;
  cameraCode: string | null;
  logs: LogEntry[];
  onClose: () => void;
}

export function LogViewer({ isOpen, cameraCode, logs, onClose }: LogViewerProps) {

  const getLogIcon = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'ERROR':
        return <AlertCircle className="w-4 h-4 text-rose-400" />;
      case 'WARN':
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      default:
        return <Info className="w-4 h-4 text-blue-400" />;
    }
  };

  const getLogColor = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'ERROR':
        return 'border-l-rose-500 bg-rose-500/10';
      case 'WARN':
      case 'WARNING':
        return 'border-l-amber-500 bg-amber-500/10';
      default:
        return 'border-l-blue-500 bg-blue-500/10';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    if (!timestamp) return '-';
    try {
      const date = new Date(timestamp);
      return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch (e) {
      return timestamp;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] max-h-[80vh] glass-card shadow-2xl z-50 flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-800 rounded-lg">
                  <Terminal className="w-5 h-5 text-gray-400" />
                </div>
                <div>
                  <h2 className="m-0 text-lg font-semibold text-gray-100">System Logs</h2>
                  <p className="text-xs text-gray-500 mt-1 font-mono">Camera: {cameraCode}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              {logs.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Terminal className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>No recent logs found</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {logs.map((log, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`p-3 border-l-3 rounded-r-lg ${getLogColor(log.level)} flex gap-3 text-sm font-mono`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {getLogIcon(log.level)}
                      </div>
                      <div className="flex-1 break-words">
                        <span className="text-gray-400 mr-3">[{formatTimestamp(log.timestamp)}]</span>
                        <span className="text-gray-200">{log.message}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between bg-black/20">
              <p className="text-xs text-gray-500 m-0">
                Recent 50 logs auto-fetched from go2rtc
              </p>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 transition-all text-sm font-medium"
              >
                Close
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}