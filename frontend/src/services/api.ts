import axios from 'axios';
import {
    ApiResponse,
    CameraDto,
    Page,
    ConnectionTestResult,
    LogResponse,
    PreviewUrlResponse
} from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE || '/api';

const api = axios.create({
    baseURL: API_BASE_URL,
});

export const cameraApi = {
    // 3.1 List
    getCameras: async (page = 0, size = 20, sort = 'id,desc'): Promise<Page<CameraDto>> => {
        const response = await api.get<ApiResponse<Page<CameraDto>>>('/cameras', {
            params: { page, size, sort }
        });
        return response.data.data;
    },

    // 3.2 Detail
    getCamera: async (id: number): Promise<CameraDto> => {
        const response = await api.get<ApiResponse<CameraDto>>(`/cameras/${id}`);
        return response.data.data;
    },

    // 3.3 Create
    createCamera: async (camera: CameraDto): Promise<CameraDto> => {
        const response = await api.post<ApiResponse<CameraDto>>('/cameras', camera);
        return response.data.data;
    },

    // 3.4 Update
    updateCamera: async (id: number, camera: CameraDto): Promise<CameraDto> => {
        const response = await api.put<ApiResponse<CameraDto>>(`/cameras/${id}`, camera);
        return response.data.data;
    },

    // 3.5 Delete
    deleteCamera: async (id: number): Promise<void> => {
        await api.delete<ApiResponse<null>>(`/cameras/${id}`);
    },

    // 3.6 Enable/Disable
    toggleEnable: async (id: number, enabled: boolean): Promise<void> => {
        await api.patch<ApiResponse<null>>(`/cameras/${id}/enable`, { enabled });
    },

    // 4.1 Preview URL
    getPreviewUrl: async (id: number): Promise<PreviewUrlResponse> => {
        const response = await api.get<ApiResponse<PreviewUrlResponse>>(`/cameras/${id}/preview-url`);
        return response.data.data;
    },

    // 4.2 Test Connection
    testConnection: async (id: number): Promise<ConnectionTestResult> => {
        const response = await api.post<ApiResponse<ConnectionTestResult>>(`/cameras/${id}/test-connection`);
        return response.data.data;
    },

    // 4.3 Logs
    getLogs: async (id: number): Promise<LogResponse> => {
        const response = await api.get<ApiResponse<LogResponse>>(`/cameras/${id}/logs`);
        return response.data.data;
    },
};
