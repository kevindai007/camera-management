// Basic API Response Structure
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface Page<T> {
  content: T[];
  pageable: any;
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

// Enums
export type ConfigMode = 'SIMPLE' | 'ADVANCED';
export type SyncStatus = 'PENDING_SYNC' | 'IN_SYNC' | 'OUT_OF_SYNC' | 'SYNC_FAILED';
export type HealthStatus = 'OK' | 'WARNING' | 'ERROR' | 'UNKNOWN'; // Inferred from backend TRD

// Data Models
export interface SimpleConfig {
  protocol: string;
  host: string;
  port: number;
  username?: string;
  password?: string;
  path: string;
  queryString?: string;
}

export interface AdvancedConfig {
  rawUrlTemplate: string;
}

export interface CameraDto {
  id?: number; // Backend uses Long (number)
  cameraCode: string;
  name: string;
  locationTag?: string;
  configMode: ConfigMode;
  simpleConfig?: SimpleConfig | null;
  advancedConfig?: AdvancedConfig | null;
  enabled?: boolean;
  syncStatus?: SyncStatus;
  lastSyncTime?: string;
  lastSyncError?: string;
  lastHealthStatus?: HealthStatus;
  previewUrl?: string;
}

// Logs
export interface LogEntry {
  timestamp: string;
  level: string;
  message: string;
}

export interface LogResponse {
  cameraCode: string;
  logs: LogEntry[];
}

export interface ConnectionTestResult {
  success: boolean;
  errorType?: string;
  errorMessage?: string;
  checkedAt: string;
}

export interface PreviewUrlResponse {
  cameraCode: string;
  previewUrl: string;
}

// UI specific
export type DrawerMode = 'create' | 'edit' | 'view' | null;
