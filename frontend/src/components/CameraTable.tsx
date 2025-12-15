import { useState } from 'react';
import { CameraDto, SyncStatus } from '../types';
import { MoreHorizontal, Eye, Play, FileText, Pencil, Trash2, Power } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CameraTableProps {
  cameras: CameraDto[];
  onEdit: (camera: CameraDto) => void;
  onDelete: (id: number) => void;
  onTestConnection: (id: number) => void;
  onViewLogs: (id: number) => void;
  onPreview: (camera: CameraDto) => void;
  onToggleEnable: (id: number, enabled: boolean) => void;
}

export function CameraTable({
  cameras,
  onEdit,
  onDelete,
  onTestConnection,
  onViewLogs,
  onPreview,
  onToggleEnable,
}: CameraTableProps) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);

  const getStatusColor = (status?: SyncStatus) => {
    switch (status) {
      case 'IN_SYNC':
        return 'text-emerald-400';
      case 'PENDING_SYNC':
        return 'text-blue-400';
      case 'SYNC_FAILED':
        return 'text-rose-400';
      case 'OUT_OF_SYNC':
        return 'text-orange-400';
      default:
        return 'text-slate-400';
    }
  };

  const getStatusDot = (status?: SyncStatus) => {
    const color = getStatusColor(status);
    const bgColor = color.replace('text-', 'bg-');
    const shadowColor = status === 'IN_SYNC' ? 'shadow-emerald-500/50' :
      status === 'SYNC_FAILED' ? 'shadow-rose-500/50' : '';

    return (
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${bgColor} ${shadowColor} shadow-lg ${status === 'IN_SYNC' ? 'animate-pulse' : ''}`} />
        <span className={`capitalize ${color}`}>{status?.replace(/_/g, ' ').toLowerCase()}</span>
      </div>
    );
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="glass-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left px-6 py-4 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Camera
              </th>
              <th className="text-left px-6 py-4 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Location
              </th>
              <th className="text-left px-6 py-4 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Config Mode
              </th>
              <th className="text-left px-6 py-4 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Sync Status
              </th>
              <th className="text-left px-6 py-4 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Last Sync
              </th>
              <th className="text-right px-6 py-4 text-xs font-medium text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {cameras.map((camera, index) => (
              <motion.tr
                key={camera.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onMouseEnter={() => setHoveredRow(camera.id!)}
                onMouseLeave={() => setHoveredRow(null)}
                className={`
                  border-b border-white/5 transition-all duration-200
                  ${hoveredRow === camera.id ? 'bg-white/5' : ''}
                  ${!camera.enabled ? 'opacity-60' : ''}
                `}
              >
                <td className="px-6 py-4">
                  <div>
                    <div className="text-sm text-gray-100 font-medium">{camera.name}</div>
                    <div className="text-xs text-gray-500 mt-0.5 font-mono">
                      {camera.cameraCode}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-300">
                  {camera.locationTag || '-'}
                </td>
                <td className="px-6 py-4">
                  <span className={`text-xs px-2 py-1 rounded-full border ${camera.configMode === 'SIMPLE'
                    ? 'border-blue-500/20 text-blue-400 bg-blue-500/10'
                    : 'border-slate-500/20 text-slate-400 bg-slate-500/10'
                    }`}>
                    {camera.configMode}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">
                  {getStatusDot(camera.syncStatus)}
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">
                  {formatDate(camera.lastSyncTime)}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onToggleEnable(camera.id!, !camera.enabled)}
                      className={`p-2 rounded-lg transition-colors ${camera.enabled ? 'hover:bg-red-500/10 text-emerald-400' : 'hover:bg-emerald-500/10 text-gray-500'}`}
                      title={camera.enabled ? "Disable Camera" : "Enable Camera"}
                    >
                      <Power className={`w-4 h-4 ${camera.enabled ? 'text-emerald-400' : 'text-gray-500'}`} />
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onPreview(camera)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      title="Preview"
                      disabled={!camera.enabled}
                    >
                      <Eye className={`w-4 h-4 ${!camera.enabled ? 'text-gray-600' : 'text-gray-400'}`} />
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onTestConnection(camera.id!)}
                      className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      title="Test Connection"
                    >
                      <Play className="w-4 h-4 text-gray-400" />
                    </motion.button>

                    <div className="relative">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setOpenMenuId(openMenuId === camera.id ? null : camera.id!)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <MoreHorizontal className="w-4 h-4 text-gray-400" />
                      </motion.button>

                      <AnimatePresence>
                        {openMenuId === camera.id && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setOpenMenuId(null)}
                            />
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: -10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -10 }}
                              transition={{ duration: 0.15 }}
                              className="absolute right-0 top-full mt-2 w-48 glass-card p-1 z-20 shadow-xl border border-white/10 bg-[#1a1b26]"
                            >
                              <button
                                onClick={() => {
                                  onEdit(camera);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/10 rounded-lg transition-colors"
                              >
                                <Pencil className="w-4 h-4" />
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  onViewLogs(camera.id!);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:bg-white/10 rounded-lg transition-colors"
                              >
                                <FileText className="w-4 h-4" />
                                Logs
                              </button>
                              <div className="h-px bg-white/5 my-1" />
                              <button
                                onClick={() => {
                                  onDelete(camera.id!);
                                  setOpenMenuId(null);
                                }}
                                className="w-full flex items-center gap-3 px-3 py-2 text-sm text-[--color-status-error] hover:bg-red-500/10 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                                Delete
                              </button>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      {cameras.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          No cameras found
        </div>
      )}
    </div>
  );
}