import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { CameraDto, LogEntry } from './types';
import { Header } from './components/Header';
import { StatsBar } from './components/StatsBar';
import { CameraTable } from './components/CameraTable';
import { CameraDrawer } from './components/CameraDrawer';
import { LogViewer } from './components/LogViewer';
import { PreviewModal } from './components/PreviewModal';
import { toast } from 'sonner';
import { Toaster } from './components/ui/sonner';
import { cameraApi } from './services/api';



export default function App() {
  const [cameras, setCameras] = useState<CameraDto[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [selectedCamera, setSelectedCamera] = useState<CameraDto | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLogViewerOpen, setIsLogViewerOpen] = useState(false);
  const [selectedLogCamera, setSelectedLogCamera] = useState<{ id: number; code: string } | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [previewCamera, setPreviewCamera] = useState<CameraDto | null>(null);

  // Fetch cameras
  const fetchCameras = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const page = await cameraApi.getCameras(0, 50, 'id,desc'); // Simple pagination logic for now
      setCameras(page.content);
    } catch (error) {
      console.error(error);
      toast.error('Failed to fetch cameras');
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCameras();
  }, [fetchCameras]);

  // Filter cameras by search query
  const filteredCameras = cameras.filter(camera =>
    camera.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    camera.cameraCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (camera.locationTag || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle add camera
  const handleAddCamera = () => {
    setSelectedCamera(null);
    setDrawerMode('create');
  };

  // Handle edit camera
  const handleEditCamera = (camera: CameraDto) => {
    setSelectedCamera(camera);
    setDrawerMode('edit');
  };

  // Handle delete camera
  const handleDeleteCamera = async (id: number) => {
    try {
      await cameraApi.deleteCamera(id);
      toast.success(`Camera deleted`);
      fetchCameras();
    } catch (error) {
      toast.error('Failed to delete camera');
    }
  };

  // Handle save camera
  const handleSaveCamera = async (cameraData: CameraDto) => {
    try {
      if (drawerMode === 'create') {
        await cameraApi.createCamera(cameraData);
        toast.success('Camera created successfully');
      } else if (drawerMode === 'edit' && selectedCamera?.id) {
        await cameraApi.updateCamera(selectedCamera.id, cameraData);
        toast.success('Camera updated successfully');
      }
      setDrawerMode(null);
      setSelectedCamera(null);
      fetchCameras();
    } catch (error) {
      console.error(error);
      toast.error('Failed to save camera');
    }
  };

  // Handle enable/disable
  const handleToggleEnable = async (id: number, enabled: boolean) => {
    try {
      await cameraApi.toggleEnable(id, enabled);
      toast.success(enabled ? 'Camera enabled' : 'Camera disabled');
      fetchCameras();
    } catch (error) {
      toast.error('Failed to update camera status');
    }
  };

  // Handle test connection
  const handleTestConnection = async (id: number) => {
    toast.info('Testing connection...');
    try {
      const result = await cameraApi.testConnection(id);
      if (result.success) {
        toast.success('Connection successful');
      } else {
        toast.error(`Connection failed: ${result.errorType || 'Unknown Error'}`);
      }
      // Refresh to update health status in table if needed
      fetchCameras();
    } catch (error) {
      toast.error('Failed to test connection');
    }
  };

  // Handle view logs
  const handleViewLogs = async (id: number) => {
    const camera = cameras.find(c => c.id === id);
    if (!camera) return;

    setSelectedLogCamera({ id: camera.id!, code: camera.cameraCode });
    setIsLogViewerOpen(true);
    setLogs([]); // Clear previous logs

    try {
      const logResponse = await cameraApi.getLogs(id);
      setLogs(logResponse.logs);
    } catch (error) {
      toast.error('Failed to fetch logs');
    }
  };

  // Handle preview
  const handlePreview = (camera: CameraDto) => {
    setPreviewCamera(camera);
  };

  return (
    <div className="min-h-screen p-6 relative z-10 text-gray-100">
      <Toaster
        theme="dark"
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--glass-bg)',
            border: '1px solid var(--glass-border)',
            color: '#e5e7eb',
            backdropFilter: 'blur(16px)',
          },
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-[1600px] mx-auto space-y-6"
      >
        {/* Header */}
        <Header
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onAddCamera={handleAddCamera}
          onRefresh={fetchCameras}
          isRefreshing={isRefreshing}
        />

        {/* Stats */}
        <StatsBar cameras={cameras} />

        {/* Camera Table */}
        <CameraTable
          cameras={filteredCameras}
          onEdit={handleEditCamera}
          onDelete={handleDeleteCamera}
          onTestConnection={handleTestConnection}
          onViewLogs={handleViewLogs}
          onPreview={handlePreview}
          onToggleEnable={handleToggleEnable}
        />
      </motion.div>

      {/* Drawer */}
      <CameraDrawer
        mode={drawerMode}
        camera={selectedCamera}
        onClose={() => {
          setDrawerMode(null);
          setSelectedCamera(null);
        }}
        onSave={handleSaveCamera}
      />

      {/* Log Viewer */}
      <LogViewer
        isOpen={isLogViewerOpen}
        cameraCode={selectedLogCamera?.code || null}
        logs={logs}
        onClose={() => {
          setIsLogViewerOpen(false);
          setSelectedLogCamera(null);
          setLogs([]);
        }}
      />

      {/* Preview Modal */}
      <PreviewModal
        camera={previewCamera}
        onClose={() => setPreviewCamera(null)}
      />
    </div>
  );
}
