import { useState, useEffect } from 'react';
import { CameraDto, ConfigMode, SimpleConfig, AdvancedConfig } from '../types';
import { X, Save, Loader2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CameraDrawerProps {
  mode: 'create' | 'edit' | 'view' | null;
  camera: CameraDto | null;
  onClose: () => void;
  onSave: (camera: CameraDto) => Promise<void>;
}

const DEFAULT_SIMPLE_CONFIG: SimpleConfig = {
  protocol: 'rtsp',
  host: '',
  port: 554,
  username: '',
  password: '',
  path: '',
  queryString: ''
};

const DEFAULT_ADVANCED_CONFIG: AdvancedConfig = {
  rawUrlTemplate: ''
};

export function CameraDrawer({ mode, camera, onClose, onSave }: CameraDrawerProps) {
  const [formData, setFormData] = useState<Partial<CameraDto>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [configMode, setConfigMode] = useState<ConfigMode>('SIMPLE');

  useEffect(() => {
    if (camera) {
      setFormData(camera);
      setConfigMode(camera.configMode);
    } else {
      setFormData({
        name: '',
        locationTag: '',
        enabled: true,
        configMode: 'SIMPLE',
        simpleConfig: { ...DEFAULT_SIMPLE_CONFIG },
        advancedConfig: { ...DEFAULT_ADVANCED_CONFIG }
      });
      setConfigMode('SIMPLE');
    }
  }, [camera, mode]);

  const updateSimpleConfig = (field: keyof SimpleConfig, value: any) => {
    setFormData(prev => ({
      ...prev,
      simpleConfig: {
        ...DEFAULT_SIMPLE_CONFIG,
        ...prev.simpleConfig,
        [field]: value
      }
    }));
  };

  const updateAdvancedConfig = (value: string) => {
    setFormData(prev => ({
      ...prev,
      advancedConfig: {
        rawUrlTemplate: value
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave({
        ...formData,
        configMode,
        // Ensure the non-selected config is null or ignored by backend, 
        // but for safety we send what we have.
        // Backend logic: "Update reserves other mode fields but uses current mode".
      } as CameraDto);
    } finally {
      setIsSaving(false);
    }
  };

  const isViewMode = mode === 'view';

  return (
    <AnimatePresence>
      {mode && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-[560px] glass-card rounded-l-2xl shadow-2xl z-50 flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
              <h2 className="m-0 text-lg font-semibold text-gray-100">
                {mode === 'create' && 'Add New Camera'}
                {mode === 'edit' && 'Edit Camera'}
                {mode === 'view' && 'Camera Details'}
              </h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar">
              <div className="space-y-6">
                {/* Basic Info */}
                <div className="space-y-4">
                  <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Basic Information</h3>

                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Camera Name *</label>
                    <input
                      type="text"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      disabled={isViewMode}
                      required
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                      placeholder="e.g., Front Door Camera"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Camera Code *</label>
                    <input
                      type="text"
                      value={formData.cameraCode || ''}
                      onChange={(e) => setFormData({ ...formData, cameraCode: e.target.value })}
                      disabled={isViewMode || mode === 'edit'} // Usually code is immutable
                      required
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                      placeholder="e.g., cam_01"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Location / Tag</label>
                    <input
                      type="text"
                      value={formData.locationTag || ''}
                      onChange={(e) => setFormData({ ...formData, locationTag: e.target.value })}
                      disabled={isViewMode}
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                      placeholder="e.g., Building A"
                    />
                  </div>
                </div>

                {/* Configuration Mode */}
                <div className="pt-6 border-t border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Configuration</h3>
                    {!isViewMode && (
                      <div className="flex bg-white/5 rounded-lg p-1 border border-white/10">
                        <button
                          type="button"
                          onClick={() => setConfigMode('SIMPLE')}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${configMode === 'SIMPLE'
                            ? 'bg-blue-600 text-white shadow-lg'
                            : 'text-gray-400 hover:text-white'
                            }`}
                        >
                          Simple
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfigMode('ADVANCED')}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${configMode === 'ADVANCED'
                            ? 'bg-slate-600 text-white shadow-lg'
                            : 'text-gray-400 hover:text-white'
                            }`}
                        >
                          Advanced
                        </button>
                      </div>
                    )}
                  </div>

                  {configMode === 'SIMPLE' ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="block text-sm text-gray-300 mb-2">Protocol</label>
                          <input
                            type="text"
                            value={formData.simpleConfig?.protocol || 'rtsp'}
                            onChange={(e) => updateSimpleConfig('protocol', e.target.value)}
                            disabled={isViewMode}
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                          />
                        </div>
                        <div className="col-span-1.5">
                          <label className="block text-sm text-gray-300 mb-2">Host *</label>
                          <input
                            type="text"
                            value={formData.simpleConfig?.host || ''}
                            onChange={(e) => updateSimpleConfig('host', e.target.value)}
                            disabled={isViewMode}
                            required={configMode === 'SIMPLE'}
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                            placeholder="192.168.1.100"
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-gray-300 mb-2">Port *</label>
                          <input
                            type="number"
                            value={formData.simpleConfig?.port || 554}
                            onChange={(e) => updateSimpleConfig('port', parseInt(e.target.value))}
                            disabled={isViewMode}
                            required={configMode === 'SIMPLE'}
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm text-gray-300 mb-2">Username</label>
                          <input
                            type="text"
                            value={formData.simpleConfig?.username || ''}
                            onChange={(e) => updateSimpleConfig('username', e.target.value)}
                            disabled={isViewMode}
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-sm text-gray-300 mb-2">Password</label>
                          <input
                            type="password"
                            value={formData.simpleConfig?.password || ''}
                            onChange={(e) => updateSimpleConfig('password', e.target.value)}
                            disabled={isViewMode}
                            className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                            placeholder={mode === 'edit' ? '******' : ''}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Path *</label>
                        <input
                          type="text"
                          value={formData.simpleConfig?.path || ''}
                          onChange={(e) => updateSimpleConfig('path', e.target.value)}
                          disabled={isViewMode}
                          required={configMode === 'SIMPLE'}
                          className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                          placeholder="/axis-media/media.amp"
                        />
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      <div className="bg-slate-500/10 border border-slate-500/20 rounded-lg p-3 text-sm text-slate-300 flex items-start gap-2">
                        <Info className="w-4 h-4 mt-0.5 shrink-0" />
                        <p>
                          Enter the full URL template. Use <code>{'{password}'}</code> as a placeholder for the password.
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Raw URL Template *</label>
                        <textarea
                          value={formData.advancedConfig?.rawUrlTemplate || ''}
                          onChange={(e) => updateAdvancedConfig(e.target.value)}
                          disabled={isViewMode}
                          required={configMode === 'ADVANCED'}
                          rows={4}
                          className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50 font-mono text-sm leading-relaxed"
                          placeholder="rtsp://admin:{password}@192.168.1.100:554/stream"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Password (for placeholder)</label>
                        <input
                          type="password"
                          // Backend might return empty for password, users re-enter if updating
                          value={formData.simpleConfig?.password || ''}
                          onChange={(e) => updateSimpleConfig('password', e.target.value)}
                          disabled={isViewMode}
                          className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-lg text-gray-100 placeholder-gray-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all disabled:opacity-50"
                        />
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>
            </form>

            {/* Footer */}
            {!isViewMode && (
              <div className="px-6 py-4 border-t border-white/10 flex items-center justify-end gap-3 bg-black/20">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-gray-300 transition-all text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isSaving}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-white transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-900/20 text-sm font-medium"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Camera
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}