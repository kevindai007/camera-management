# 摄像头管理平台后端 TRD（V1 · Spring Boot / JPA / PostgreSQL）
Java version: JDK 21
## 1. 领域与边界

### 1.1 领域拆分

**核心域**：摄像头配置管理（Camera Configuration）

**支撑子域**：
*   流同步与运行时管理（Stream Sync）
*   健康检测与排障（Diagnostics）
*   操作审计与权限（Audit & Access Control）

### 1.2 Bounded Context

#### CameraConfig BC
负责摄像头配置的建模与持久化。
*   **聚合根**：`Camera`
*   **值对象**：`SimpleConfig`, `AdvancedConfig`, `HealthState`

#### StreamSync BC
负责 DB 与 go2rtc stream 的一致性。
*   **聚合根**：`StreamSyncTask`（逻辑概念，不必持久化，主要体现在服务与定时任务）

#### Diagnostics BC
单摄像头健康检测、go2rtc 日志查询。
*   **聚合根**：`CameraHealthCheckLog`

#### Audit BC
操作审计。
*   **聚合根**：`CameraAuditLog`

---

## 2. 数据模型（PostgreSQL + JPA）

### 2.1 `camera`（聚合根）

```sql
CREATE TABLE camera (
  id               BIGSERIAL PRIMARY KEY,
  camera_code      VARCHAR(64) NOT NULL UNIQUE,
  name             VARCHAR(255) NOT NULL,
  location_tag     VARCHAR(255),

  config_mode      VARCHAR(16) NOT NULL, -- SIMPLE / ADVANCED

  -- SIMPLE 模式字段
  protocol         VARCHAR(32),
  host             VARCHAR(255),
  port             INTEGER,
  username         VARCHAR(255),
  password_cipher  TEXT,
  path             VARCHAR(512),
  query_string     VARCHAR(512),

  -- ADVANCED 模式字段
  raw_url_template TEXT,

  enabled          BOOLEAN NOT NULL DEFAULT TRUE,

  sync_status      VARCHAR(32) NOT NULL, -- PENDING_SYNC / IN_SYNC / OUT_OF_SYNC / SYNC_FAILED
  last_sync_time   TIMESTAMPTZ,
  last_sync_error  TEXT,

  last_health_status      VARCHAR(32),  -- OK / WARNING / ERROR / UNKNOWN
  last_health_error_code  VARCHAR(64),  -- AUTH / TIMEOUT / NO_ROUTE / CONNECTION / UNKNOWN
  last_health_error_msg   TEXT,

  created_by       VARCHAR(128) NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by       VARCHAR(128),
  updated_at       TIMESTAMPTZ
);
```

**领域规则**（由 JPA + 校验实现）：
*   `camera_code`：字母 / 数字 / 下划线，最大长度 64，全局唯一。
*   `config_mode = 'SIMPLE'` 时：`protocol`, `host`, `port`, `username`, `password_cipher`, `path` 均不为 NULL。
*   `config_mode = 'ADVANCED'` 时：`raw_url_template` 不为 NULL。
*   SIMPLE 和 ADVANCED 字段互不依赖，更新时保留另一模式的字段但逻辑上不使用。

### 2.2 `camera_audit_log`

```sql
CREATE TABLE camera_audit_log (
  id              BIGSERIAL PRIMARY KEY,
  camera_id       BIGINT NOT NULL,
  camera_code     VARCHAR(64),
  operation_type  VARCHAR(32) NOT NULL, -- CREATE / UPDATE / DELETE / DISABLE / HEALTH_CHECK / LOG_VIEW
  operator_id     VARCHAR(128),
  operator_name   VARCHAR(255),
  operation_detail JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_camera_audit_log_camera_id_created_at
  ON camera_audit_log (camera_id, created_at DESC);
```

### 2.3 `camera_health_check_log`

```sql
CREATE TABLE camera_health_check_log (
  id             BIGSERIAL PRIMARY KEY,
  camera_id      BIGINT NOT NULL,
  camera_code    VARCHAR(64),
  check_type     VARCHAR(16) NOT NULL, -- MANUAL / AUTO（V1 先用 MANUAL）
  result         VARCHAR(16) NOT NULL, -- SUCCESS / FAILED
  error_type     VARCHAR(32),          -- AUTH / TIMEOUT / NO_ROUTE / CONNECTION / UNKNOWN
  error_message  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_camera_health_check_camera_id_created_at
  ON camera_health_check_log (camera_id, created_at DESC);
```

---

## 3. go2rtc 集成设计

### 3.1 部署前置条件

在同一台服务器启动 `go2rtc` 常驻进程，例如：
```bash
./go2rtc_linux_amd64 -config /opt/go2rtc/go2rtc.yaml
```

**go2rtc HTTP API 监听地址：**

`go2rtc.yaml` 关键配置示例：
```yaml
api:
  listen: ":1984"
```

**后端配置：**
```yaml
go2rtc:
  base-url: http://127.0.0.1:1984
```

### 3.2 使用的 go2rtc HTTP API

以 `base = http://127.0.0.1:1984` 为例。

#### 健康检查
*   **Method**: `GET {base}/api`
*   **用途**: 用于启动时和运行时健康检查。

#### 查询所有 streams
*   **Method**: `GET {base}/api/streams`
*   **用途**: 返回当前所有 stream 的配置，用于 Diff 巡检。

#### 创建 / 更新 stream
*   **Method**: `PUT {base}/api/streams?src={url}&name={camera_code}`
*   **用途**: 用于摄像头新增或修改后的同步。

#### 删除 stream
*   **Method**: `DELETE {base}/api/streams?src={camera_code}`
*   **用途**: 用于摄像头禁用或删除后的同步。

#### 预加载 stream（健康检测）
*   **Method**: `PUT {base}/api/preload?src={camera_code}&video=all&audio=all`
*   **用途**: 用于触发 go2rtc 主动拉流检查。

#### 获取 go2rtc 日志（简易排障方案）
*   **Method**: `GET {base}/api/log`
*   **用途**: 后端在结果中按 `camera_code` 过滤相关日志行。

---

## 4. URL 拼装规则（领域逻辑）

### 4.1 SIMPLE 模式

`buildRtspUrl(Camera camera)`：

```
{protocol}://{username}:{password}@{host}:{port}{path}{?query_string}
```

*   `path` 必须以 `/` 开头。
*   `username` 与 `password` 使用 URL 编码。
*   `password` 从 `password_cipher` 解密得到。
*   `query_string` 为空则省略 `?` 部分。

### 4.2 ADVANCED 模式

`buildAdvancedUrl(Camera camera)`：

*   默认直接使用 `raw_url_template` 作为 URL。
*   如模板中包含 `{password}`，后端用解密后的密码替换。

---

## 5. REST API 设计（后端）

### 5.1 认证与角色(本期不做,后期我手动实现)

**认证信息从网关或 SSO 注入：**
*   `X-User-Id`
*   `X-User-Name`
*   `X-User-Roles`（逗号分隔，如：`ADMIN,VIEWER`）

**Spring Security 角色：**
*   `ROLE_ADMIN`：新增、修改、禁用、删除、测试连接、触发对账。
*   `ROLE_VIEWER`：查询列表、详情、预览 URL、日志查看。

### 5.2 通用错误格式

```json
{
  "code": "CAMERA_SYNC_FAILED",
  "message": "sync go2rtc failed",
  "details": {
    "go2rtcStatus": 500,
    "go2rtcBody": "..."
  }
}
```

### 5.3 摄像头配置 API

#### 5.3.1 新增摄像头

*   **Endpoint**: `POST /api/cameras`
*   **Role**: `ADMIN`

**请求体：**
```json
{
  "name": "SSMC Entrance 1",
  "cameraCode": "ssmc_5",
  "locationTag": "SSMC/Entrance",
  "configMode": "SIMPLE",
  "simpleConfig": {
    "protocol": "rtsp",
    "host": "172.29.0.14",
    "port": 554,
    "username": "DOH",
    "password": "12345",
    "path": "/axis-media/media.amp",
    "queryString": ""
  },
  "advancedConfig": null,
  "enabled": true
}
```

**处理步骤：**
1.  校验 `camera_code` 规则与唯一性。
2.  校验 `configMode` 对应必填字段。
3.  加密密码，写入 `camera.password_cipher`。
4.  设置 `sync_status = PENDING_SYNC`。
5.  通过 `Go2rtcClient.createOrUpdateStream(cameraCode, url)` 同步 go2rtc。
    *   **同步成功**：`sync_status = IN_SYNC`，`last_sync_time = now`。
    *   **同步失败**：`sync_status = SYNC_FAILED`，记录 `last_sync_error`。
6.  写入 `camera_audit_log`（`operation_type = CREATE`）。

**响应体：**
*   返回完整 camera DTO（不含明文密码）。

#### 5.3.2 更新摄像头

*   **Endpoint**: `PUT /api/cameras/{id}`
*   **Role**: `ADMIN`

**步骤**：与新增一致，`operation_type = UPDATE`，`sync_status` 重置为 `PENDING_SYNC` 后重新同步。

#### 5.3.3 禁用 / 启用摄像头

*   **Endpoint**: `PATCH /api/cameras/{id}/enable`
*   **Role**: `ADMIN`

**请求体：**
```json
{ "enabled": false }
```

**处理：**
1.  更新 DB 中 `enabled` 字段。
2.  若 `enabled = false`：
    *   `Go2rtcClient.deleteStream(cameraCode)`。
3.  若 `enabled = true`：
    *   `createOrUpdateStream`。
4.  写审计日志（`DISABLE` 或 `ENABLE`）。

#### 5.3.4 删除摄像头

*   **Endpoint**: `DELETE /api/cameras/{id}`
*   **Role**: `ADMIN`

**处理：**
1.  根据 `id` 查询 camera。
2.  调用 `deleteStream(cameraCode)`。
3.  删除 DB 记录。
4.  审计日志（`DELETE`）。

#### 5.3.5 列表查询

*   **Endpoint**: `GET /api/cameras`
*   **Role**: `ADMIN / VIEWER`

**查询参数：**
*   `page`, `size`
*   `enabled`
*   `syncStatus`
*   `keyword`（在 `name` / `camera_code` / `location_tag` 上模糊匹配）

**响应：**
*   分页 DTO 列表，不包含密码字段。

#### 5.3.6 详情查询

*   **Endpoint**: `GET /api/cameras/{id}`
*   **Role**: `ADMIN / VIEWER`

**响应：**
*   返回完整配置（密码以 `******` 形式掩码）。

### 5.4 预览 API

#### 5.4.1 获取摄像头预览 URL

*   **Endpoint**: `GET /api/cameras/{id}/preview-url`

**规则：**
*   **VIEWER**：仅当 `enabled = true` 且 `sync_status = IN_SYNC` 时返回 URL。
*   **ADMIN**：`SYNC_FAILED` / `OUT_OF_SYNC` 也允许返回 URL（支持排障）。

**响应：**
```json
{
  "cameraCode": "ssmc_5",
  "previewUrl": "https://mydomain.com/api/camera/live?c=ssmc_5"
}
```

### 5.5 健康检测 API

#### 5.5.1 测试连接

*   **Endpoint**: `POST /api/cameras/{id}/test-connection`
*   **Role**: `ADMIN`

**处理步骤（使用现有 stream + preload）：**
1.  查 camera，拼接 URL。
2.  调用 `createOrUpdateStream(cameraCode, url)`，确保 go2rtc 中存在该 stream。
3.  调用 `preload(cameraCode)`。
4.  根据 HTTP 状态码和异常类型映射：
    *   `4xx` 且含 `401` / `403` → `error_type = AUTH`
    *   超时 → `TIMEOUT`
    *   `No route to host` / 连接失败 → `NO_ROUTE` 或 `CONNECTION`
    *   其他 → `UNKNOWN`
5.  写 `camera_health_check_log`。
6.  写审计日志（`HEALTH_CHECK`）。

**响应：**
```json
{
  "success": false,
  "errorType": "AUTH",
  "errorMessage": "401 Unauthorized from go2rtc",
  "checkedAt": "2025-12-13T11:00:00Z"
}
```

### 5.6 日志查看 API

#### 5.6.1 查询相关日志

*   **Endpoint**: `GET /api/cameras/{id}/logs`
*   **Role**: `ADMIN / VIEWER`

**查询参数：**
*   `limit`（默认 50）
*   `sinceMinutes`（默认 60）

**处理步骤：**
1.  查 `camera_code`。
2.  调用 `getLogs()` 获取 go2rtc 日志文本。
3.  在后端按 `camera_code` 过滤，选取最近的若干条。
4.  写审计日志（`LOG_VIEW`）。

**响应：**
```json
{
  "cameraCode": "ssmc_5",
  "logs": [
    {
      "timestamp": "2025-12-13T10:59:30Z",
      "level": "WARN",
      "message": "401 Unauthorized for stream ssmc_5"
    }
  ]
}
```

### 5.7 同步管理 API

#### 5.7.1 手动触发对账

*   **Endpoint**: `POST /api/cameras/sync/reconcile`
*   **Role**: `ADMIN`

**处理步骤：**
1.  DB 查询所有 `enabled = true` camera 列表。
2.  调用 `listStreams()` 获取 go2rtc streams。
3.  计算：
    *   `toAddOrUpdate`
    *   `toDelete`
4.  **检查删除比例**：
    *   若 `toDelete.size() > 0.3 * enabledCount`：本轮不执行删除（保护机制）。
5.  对 `toAddOrUpdate` 调用 `createOrUpdateStream`。
6.  对 `toDelete` 调用 `deleteStream`。
7.  更新 `sync_status` 和 `last_sync_time`。

**响应：**
```json
{
  "addedOrUpdated": ["ssmc_5", "ssmc_6"],
  "deleted": ["ssmc_2"],
  "deleteSkippedByThreshold": false
}
```

---

## 6. 定时任务设计

### 6.1 巡检任务

*   **调度**：`fixedDelay = 300s`，可配置。
*   **逻辑**：与 5.7.1 相同，但无外部调用，仅在后台运行。
*   **结果**：记录执行结果在应用日志中，出现异常时打印告警日志。

---

## 7. 安全与质量属性

### 7.1 安全
*   所有接口通过网关层统一鉴权，后端按角色校验。
*   摄像头密码只以加密形式存储。
*   所有对 go2rtc 的请求使用内网地址。
*   对外统一为 HTTPS 域名，例如 `https://mydomain.com/api/...`。

### 7.2 可用性 / 容错
*   **go2rtc 不可用时**：
    *   摄像头 CRUD 正常执行。
    *   接口返回 `syncStatus = SYNC_FAILED`，前端展示同步失败状态。
*   巡检删除操作受 30% 阈值保护，防止误删大量 stream。

### 7.3 可观测性
*   暴露 `/actuator/health`。
*   将 go2rtc 调用异常和同步结果写入应用日志。
*   可在后续版本增加 Prometheus 指标（同步失败数、健康检查失败数）。

### 7.4 可维护性与扩展性
*   go2rtc 调用集中在 `Go2rtcClient`。
*   同步策略集中在 `Go2rtcSyncService`。
*   后续扩展多实例 go2rtc 时，仅调整 SyncService 内的“实例选择逻辑”与配置结构，不影响 Controller 层与 Camera 聚合。