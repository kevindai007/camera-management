# 摄像头管理平台前端对接文档 (V1)

本文档基于后端代码实现（Spring Boot）及 TRD 生成，供前端开发人员查阅。

## 1. 基础约定

### 1.1 接口地址
*   **Base URL**: `http://{server}:8080`
*   **API Prefix**: `/api`

### 1.2 通用响应结构
所有接口均返回统一的 JSON 结构：

```typescript
interface ApiResponse<T> {
  code: number;      // 200 表示成功，非 200 表示业务异常
  message: string;   // 提示信息
  data: T;           // 业务数据
}
```

### 1.3 异常处理
*   **HTTP 200**: 业务处理成功或业务逻辑校验失败（通过 `code` 区分）。
*   **HTTP 400**: 参数校验错误（Validation Error），`message` 会包含具体错误字段。
*   **HTTP 500**: 系统内部错误。

---

## 2. 数据字典 (Enums)

### 2.1 ConfigMode (配置模式)
*   `SIMPLE`: 简易模式（表单字段拼接）
*   `ADVANCED`: 高级模式（自定义 URL 模板）

### 2.2 SyncStatus (同步状态)
*   `PENDING_SYNC`: 等待同步
*   `IN_SYNC`: 已同步（正常）
*   `OUT_OF_SYNC`: 不同步（废弃或中间态）
*   `SYNC_FAILED`: 同步失败（需检查 `lastSyncError`）

---

## 3. 摄像头管理 API

### 3.1 查询摄像头列表
*   **URL**: `GET /api/cameras`
*   **参数**:
    *   `page`: 页码（0 开始，默认 0）
    *   `size`: 每页条数（默认 20）
    *   `sort`: 排序，如 `id,desc`
*   **响应**: `Page<CameraDto>`

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "content": [
      {
        "id": 1,
        "cameraCode": "cam_01",
        "name": "Front Door",
        "locationTag": "Building A",
        "configMode": "SIMPLE",
        "enabled": true,
        "syncStatus": "IN_SYNC",
        "lastSyncTime": "2023-12-14T10:00:00",
        "previewUrl": null
      }
    ],
    "pageable": { ... },
    "totalElements": 1,
    "totalPages": 1
  }
}
```

### 3.2 查询摄像头详情
*   **URL**: `GET /api/cameras/{id}`
*   **响应**: `CameraDto` (包含完整配置信息，密码字段为 `******`)

### 3.3 新增摄像头
*   **URL**: `POST /api/cameras`
*   **Body**: `CameraDto`

**SIMPLE 模式示例：**
```json
{
  "cameraCode": "cam_02",
  "name": "Back Door",
  "locationTag": "Building B",
  "configMode": "SIMPLE",
  "simpleConfig": {
    "protocol": "rtsp",
    "host": "192.168.1.101",
    "port": 554,
    "username": "admin",
    "password": "realPassword123", 
    "path": "/mpeg4",
    "queryString": ""
  }
}
```

**ADVANCED 模式示例：**
```json
{
  "cameraCode": "cam_03",
  "name": "Custom Cam",
  "configMode": "ADVANCED",
  "advancedConfig": {
    "rawUrlTemplate": "rtsp://admin:{password}@192.168.1.103:554/stream"
  },
  "simpleConfig": {
      "password": "realPassword123" 
  }
}
```
*注意：在 Advanced 模式下，密码仍然建议通过 `simpleConfig.password` 传递，以便后端加密存储并替换模板中的 `{password}` 占位符。*

### 3.4 修改摄像头
*   **URL**: `PUT /api/cameras/{id}`
*   **Body**: `CameraDto` (结构同新增)
*   **注意**: 即使是 Update，密码字段如果留空，后端不会更新密码；如需修改密码，请传入新密码。

### 3.5 删除摄像头
*   **URL**: `DELETE /api/cameras/{id}`
*   **响应**: `data: null`

### 3.6 启用/禁用
*   **URL**: `PATCH /api/cameras/{id}/enable`
*   **Body**:
```json
{
  "enabled": true
}
```

---

## 4. 诊断与预览 API

### 4.1 获取预览地址
*   **URL**: `GET /api/cameras/{id}/preview-url`
*   **响应**:

```json
{
  "code": 200,
  "data": {
    "cameraCode": "cam_01",
    "previewUrl": "https://mydomain.com/api/camera/live?c=cam_01"
  }
}
```
*前端可直接使用 `previewUrl` 进行播放（FLV/HLS/WebRTC）。*

### 4.2 测试连接
*   **URL**: `POST /api/cameras/{id}/test-connection`
*   **描述**: 触发后端调用 go2rtc preload 接口，验证流是否可用。
*   **响应**:

```json
{
  "code": 200,
  "data": {
    "success": true,        // true 表示连接成功 
    "errorType": null,      // 失败时返回：AUTH, TIMEOUT, NO_ROUTE, UNKNOWN
    "errorMessage": null,
    "checkedAt": "2023-12-14T10:05:00"
  }
}
```

### 4.3 查询日志
*   **URL**: `GET /api/cameras/{id}/logs`
*   **响应**:

```json
{
  "code": 200,
  "data": {
    "cameraCode": "cam_01",
    "logs": [
      {
        "timestamp": "2023-12-14T10:04:59",
        "level": "INFO",
        "message": "Stream registered: cam_01"
      }
    ]
  }
}
```

---

## 5. TypeScript 定义参考

```typescript
export interface CameraDto {
  id?: number;
  cameraCode: string;
  name: string;
  locationTag?: string;
  configMode: 'SIMPLE' | 'ADVANCED';
  simpleConfig?: SimpleConfig;
  advancedConfig?: AdvancedConfig;
  enabled?: boolean;
  syncStatus?: 'PENDING_SYNC' | 'IN_SYNC' | 'OUT_OF_SYNC' | 'SYNC_FAILED';
  lastSyncTime?: string;
  lastSyncError?: string;
  lastHealthStatus?: string;
  previewUrl?: string; // 列表页可能不返回，需调用详情或预览接口
}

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
```
