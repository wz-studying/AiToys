/**
 * hub.go — WebSocket 全局连接管理器
 *
 * 职责：
 *   1. 按 userId 管理所有在线 WS 连接
 *   2. 提供 Broadcast() 方法供 service 层调用，向指定用户的连接推送事件
 *   3. 路由透明：handler 只管注册 session，service 只管调用 Broadcast
 *
 * 约束（sync.md §6.1）：
 *   - Hub 不连接数据库（业务数据走 service → Hub 注入）
 *   - 不使用 sync.Mutex（gorilla/websocket 写入已并发安全）
 */

package hub

import (
	"encoding/json"
	"log"
	"sync"

	"github.com/gorilla/websocket"
)

// EventType 事件类型枚举（与 sync.md §3.2 保持一致）
type EventType string

const (
	EventPong           EventType = "pong"
	EventDeviceStatus   EventType = "device:status"
	EventDeviceBattery  EventType = "device:battery"
	EventDeviceActivity EventType = "device:activity"
	EventHabitCompleted EventType = "habit:completed"
	EventHabitCreated   EventType = "habit:created"
	EventHabitUpdated   EventType = "habit:updated"
	EventHabitDeleted   EventType = "habit:deleted"
	EventDialogueNew    EventType = "dialogue:new"
	EventMedalUnlocked  EventType = "medal:unlocked"
	EventPointsChanged  EventType = "points:changed"
)

// wsEvent 服务端 → 客户端的消息帧结构（与 sync.md §3.2 payload 对应）
type wsEvent struct {
	Type    EventType              `json:"type"`
	Payload map[string]interface{} `json:"payload,omitempty"`
}

// Hub 全局连接管理器（单例）
type Hub struct {
	mu       sync.RWMutex
	sessions map[int64]*wsSession // userId → session
}

// wsSession 单个用户 WS 会话
type wsSession struct {
	UserID int64
	conn   *websocket.Conn
	// send 事件缓冲 channel。
	// 必须带缓冲：Hub.Broadcast 使用非阻塞发送（select+default），
	// 无缓冲 channel 在写端尚未被 writePump 接收时会直接丢事件。
	send chan []byte
}

// sendBufferSize 单个会话的事件缓冲深度
const sendBufferSize = 64

// 全局单例
var globalHub *Hub
var initOnce sync.Once

// GetHub 获取全局 Hub 实例
func GetHub() *Hub {
	initOnce.Do(func() {
		globalHub = &Hub{
			sessions: make(map[int64]*wsSession),
		}
	})
	return globalHub
}

// Register 将 userId 的 WS 连接注册到 Hub
// 一个 userId 只保留最新一个 WS 连接（旧连接关闭）
func (h *Hub) Register(userID int64, conn *websocket.Conn) {
	h.mu.Lock()
	defer h.mu.Unlock()

	// 如果已有旧 session，先关闭其 channel（触发 writePump 退出）
	if old, ok := h.sessions[userID]; ok {
		close(old.send)
	}

	sess := &wsSession{
		UserID: userID,
		conn:   conn,
		send:   make(chan []byte, sendBufferSize),
	}
	h.sessions[userID] = sess
	log.Printf("[hub] user %d connected, total: %d", userID, len(h.sessions))
}

// Unregister 将 userId 的 WS 连接从 Hub 移除（连接断开时调用）
func (h *Hub) Unregister(userID int64) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if sess, ok := h.sessions[userID]; ok {
		close(sess.send)
		delete(h.sessions, userID)
		log.Printf("[hub] user %d disconnected, total: %d", userID, len(h.sessions))
	}
}

// GetSendChan 获取指定用户的消息发送 channel（供 writePump 消费）
func (h *Hub) GetSendChan(userID int64) (chan []byte, bool) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	sess, ok := h.sessions[userID]
	if !ok {
		return nil, false
	}
	return sess.send, true
}

// Broadcast 向指定 userId 的 WS 连接推送事件
// 如果用户不在线或连接已关闭，忽略（不报错）
func (h *Hub) Broadcast(userID int64, eventType EventType, payload map[string]interface{}) {
	event := wsEvent{
		Type:    eventType,
		Payload: payload,
	}
	raw, err := json.Marshal(event)
	if err != nil {
		log.Printf("[hub] marshal event failed: %v", err)
		return
	}

	// 持有读锁直到发送结束：Unregister/Register 会 close(sess.send)，
	// 若在释放锁后再发送，可能触发 "send on closed channel" panic。
	h.mu.RLock()
	sess, ok := h.sessions[userID]
	if !ok {
		h.mu.RUnlock()
		// 用户不在线，静默忽略
		return
	}

	select {
	case sess.send <- raw:
		log.Printf("[hub] broadcast %s to user %d", eventType, userID)
	default:
		// 缓冲已满，跳过本次推送
		log.Printf("[hub] channel full, skip %s to user %d", eventType, userID)
	}
	h.mu.RUnlock()
}

// BroadcastToUsers 向多个 userId 批量推送同一事件
func (h *Hub) BroadcastToUsers(userIDs []int64, eventType EventType, payload map[string]interface{}) {
	for _, uid := range userIDs {
		h.Broadcast(uid, eventType, payload)
	}
}

// SessionCount 返回当前在线连接数（调试用）
func (h *Hub) SessionCount() int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return len(h.sessions)
}
