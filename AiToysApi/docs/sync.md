# /api/v1/sync 实时同步接口契约

> 同步事件通道：WebSocket（实时）+ HTTP 长轮询（降级）。
>
> **维护人**：后端 + Web 前端对齐
> **最后修改**：2026-08-03

---

## 1、接口用途

App 启动后与服务器保持长连接，服务器主动推送"设备状态变化 / 习惯完成 / 积分变化 / 勋章解锁"等业务事件，前端收到后直接更新本地 Store 并触发 Toast / 震动 / 弹窗。

无 WS 时（Web 不支持 / 后端未实现）自动降级为 30s 轮询 `/api/v1/devices`。

---

## 2、路由表

| 类型 | 方法 | 路径 | 用途 |
|------|------|------|------|
| WebSocket | GET | `/api/v1/sync` | 实时推送（101 升级） |
| HTTP | GET | `/api/v1/sync/poll` | 降级长轮询（返回 serverTime） |

两个接口共用前缀 `/api/v1`，与 `main.go` 中 `api := r.Group("/api/v1")` 一致。

---

## 3、WebSocket 协议

### 3.1 客户端 → 服务端

| 类型 | 格式 | 用途 |
|------|------|------|
| `ping` | `{"type":"ping"}` | 心跳（30s 一次） |
| `subscribe` | `{"type":"subscribe","payload":{"userId":123}}` | 连接建立后上报 userId，注册到 Hub |

收到 `ping` → 服务端立即回 `{"type":"pong"}`（不主动周期发）。

### 3.2 服务端 → 客户端

| 类型 | 触发条件 | payload |
|------|---------|---------|
| `pong` | 客户端发 ping | `{}` |
| `device:status` | 设备上线 / 离线 | `{deviceId, deviceName, status: "online"\|"offline"}` |
| `device:battery` | 设备电量变化 | `{deviceId, battery: 0-100}` |
| `device:activity` | 设备侦测到语音活动 | `{deviceId, activity}` |
| `habit:completed` | 孩子完成习惯打卡 | `{habitId, habitName, habitIcon, childName, points, streak}` |
| `habit:created` | 习惯创建 | `{habitId}` |
| `habit:updated` | 习惯修改 | `{habitId}` |
| `habit:deleted` | 习惯删除 | `{habitId}` |
| `dialogue:new` | 新对话 | `{sessionId}` |
| `medal:unlocked` | 解锁勋章 | `{reason}` |
| `points:changed` | 积分变化 | `{childId, delta, total}` |

### 3.3 帧约束

- 单帧最大：`4096` 字节
- 读超时：`60s`（无消息自动断开）
- 写超时：`10s`
- 心跳：`30s` 服务端 ping 帧

---

## 4、HTTP 降级

`GET /api/v1/sync/poll` 立即返回 200：

```json
{
  "code": 0,
  "data": { "serverTime": 1785675254885 }
}
```

前端调用方：`syncClient.ts` 的 `startPolling()`，`intervalMs = 30000`。

---

## 5、客户端契约

### 5.1 启用开关

`AiToysApp/src/services/sync/syncClient.ts` 顶部：

```ts
const ENABLE_WS = true;  // 与后端 main.go 路由注册状态保持一致
```

设 `false` → 完全跳过 WS，永不调 `/api/v1/sync`，只走 30s 轮询。

### 5.2 状态机

```
connect()
  ├─ ENABLE_WS=false → setStatus('closed') + startPolling() + return
  ├─ wsDisabled=true → startPolling() + scheduleWsRetryProbe()
  ├─ WebSocketImpl 不可用 → startPolling()
  └─ new WebSocket(url)
        ├─ onopen → setStatus('connected') + flushBuffer + startHeartbeat
        ├─ onerror → 静默
        └─ onclose
              ├─ 异常 (code=1006/1001) → consecutiveFailures++
              ├─ ≥5(web)/3(mobile) 次 → wsDisabled=true → startPolling()
              └─ 否则 → setStatus('reconnecting') + scheduleReconnect + startPolling
```

### 5.3 业务侧订阅

```ts
client.on('device:status', (e) => { /* 更新 useDeviceStore */ });
client.on('habit:completed', (e) => { /* 触发庆祝弹窗 */ });
```

详细事件名见 §3.2。

---

## 6、禁止行为

### 6.1 后端

- 禁止在 `SyncHandler` 中连接数据库（推送事件须由 service 层 publish 注入）
- 禁止在 `readPump` / `writePump` 中使用 sync.Mutex（gorilla/websocket 写入已并发安全）
- 禁止把业务消息直接 panic 出 session（必须 recover + log）

### 6.2 前端

- 禁止绕过 `syncClient` 直接 `new WebSocket('/api/v1/sync')`
- 禁止在收到 `device:status` 时再发一次 HTTP 拉设备列表（已包含在 payload）
- 禁止把 `toggleFeedState`（开关）放在 `sync/` 目录外

---

## 7、调试 / 验证

### 7.1 验证 WS 握手

```bash
curl -i -s -H "Connection: Upgrade" -H "Upgrade: websocket" \
     -H "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==" \
     -H "Sec-WebSocket-Version: 13" \
     http://localhost:8080/api/v1/sync
```

成功 → `HTTP/1.1 101 Switching Protocols`。
失败 → `HTTP/1.1 404 Not Found`（路由未注册）。

### 7.2 验证降级

```bash
curl http://localhost:8080/api/v1/sync/poll
# → {"code":0,"data":{"serverTime":...}}
```

### 7.3 PowerShell 抓 101

```powershell
$tcp = New-Object System.Net.Sockets.TcpClient
$tcp.Connect("localhost", 8080)
$stream = $tcp.GetStream()
$req = "GET /api/v1/sync HTTP/1.1`r`nHost: localhost:8080`r`nUpgrade: websocket`r`nConnection: Upgrade`r`nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==`r`nSec-WebSocket-Version: 13`r`n`r`n"
$bytes = [System.Text.Encoding]::ASCII.GetBytes($req)
$stream.Write($bytes, 0, $bytes.Length)
$reader = New-Object System.IO.StreamReader($stream)
$reader.ReadLine()  # → HTTP/1.1 101 Switching Protocols
```

---

## 8、变更历史

| 日期 | 变更 | 提交 |
|------|------|------|
| 2026-08-02 | 注册 `/api/v1/sync` + `/sync/poll` 路由，sync_handler.go 接入 main.go | `68624dd` |
| 2026-08-02 | syncClient.ts 加 `ENABLE_WS` 开关 | （未提交） |
| 2026-08-02 | aiChat.ts 修正 `/chat/sessions/{id}/messages` → `/messages/session/{id}` | （未提交） |
| 2026-08-03 | Hub 全局连接管理器（hub/hub.go）+ sync_handler.go 接入 subscribe 机制 | — |
| 2026-08-03 | device_service.go 注入 Hub，UpdateOnlineStatus/UpdateBattery/UpdateActivity 推送 WebSocket 事件 | — |
| 2026-08-03 | 新增 HTTP 端点 `PUT /devices/:id/battery`、`POST /devices/:id/online-status`、`POST /devices/:id/activity` | — |
| 2026-08-03 | useDeviceStore 加 `activity` + `activityUpdatedAt` 字段，UI 展示动作文案，设备卡 4 态视觉差异化 | — |
