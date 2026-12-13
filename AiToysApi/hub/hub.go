package hub

import (
	"context"
	"encoding/json"
	"log"
	"sync"
	"time"

	"aitoys/aitoysapi/manage/config"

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
	// polls 长轮询事件日志：WS 不可用时客户端按 last 序号拉取。
	polls map[int64]*pollState
	// bus 跨实例事件总线；为 nil 时退化为单实例内存模式。
	bus *RedisBus
}

// storedEvent 长轮询事件条目。
type storedEvent struct {
	Seq     int64                  `json:"seq"`
	Type    EventType              `json:"type"`
	Payload map[string]interface{} `json:"payload,omitempty"`
}

// pollState 单个用户的事件日志与等待者。
type pollState struct {
	seq     int64
	events  []storedEvent
	waiters []chan struct{}
}

// pollEventLimit 每用户保留的最大事件条数，由配置提供。
func pollEventLimit() int {
	return config.GetConfigManager().LimitsConfig.PollEventLimit
}

// wsSession 单个用户 WS 会话
type wsSession struct {
	UserID int64
	conn   *websocket.Conn
	send   chan []byte
}

// sendBufferSize 单个会话的事件缓冲深度，由配置提供。
func sendBufferSize() int {
	return config.GetConfigManager().LimitsConfig.SendBufferSize
}

// 全局单例
var globalHub *Hub
var initOnce sync.Once

// GetHub 获取全局 Hub 实例
func GetHub() *Hub {
	initOnce.Do(func() {
		globalHub = &Hub{
			sessions: make(map[int64]*wsSession),
			polls:    make(map[int64]*pollState),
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
		send:   make(chan []byte, sendBufferSize()),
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
		// 用户不在线，仍写入轮询日志供降级客户端拉取
		h.recordPollEvent(userID, eventType, payload)
		h.publishCrossInstance(userID, eventType, payload)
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

	h.recordPollEvent(userID, eventType, payload)
	h.publishCrossInstance(userID, eventType, payload)
}

// SetBus 注入跨实例事件总线，nil 表示单实例。
func (h *Hub) SetBus(bus *RedisBus) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.bus = bus
}

// GetBus 返回跨实例事件总线，可能为 nil。
func (h *Hub) GetBus() *RedisBus {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return h.bus
}

// publishCrossInstance 将事件转发到其他实例，失败只记录日志。
func (h *Hub) publishCrossInstance(userID int64, eventType EventType, payload map[string]interface{}) {
	bus := h.GetBus()
	if bus == nil {
		return
	}
	if err := bus.Publish(userID, eventType, payload); err != nil {
		log.Printf("[hub] publish cross-instance failed: %v", err)
	}
}

func (h *Hub) DeliverLocal(userID int64, eventType EventType, payload map[string]interface{}) {
	event := wsEvent{Type: eventType, Payload: payload}
	raw, err := json.Marshal(event)
	if err != nil {
		return
	}
	h.mu.RLock()
	defer h.mu.RUnlock()
	sess, ok := h.sessions[userID]
	if !ok {
		return
	}
	select {
	case sess.send <- raw:
	default:
	}
}

// recordPollEvent 追加事件到轮询日志并唤醒等待者。
func (h *Hub) recordPollEvent(userID int64, eventType EventType, payload map[string]interface{}) {
	h.mu.Lock()
	defer h.mu.Unlock()

	state, ok := h.polls[userID]
	if !ok {
		if h.polls == nil {
			h.polls = make(map[int64]*pollState)
		}
		state = &pollState{}
		h.polls[userID] = state
	}
	state.seq++
	state.events = append(state.events, storedEvent{Seq: state.seq, Type: eventType, Payload: payload})
	if len(state.events) > pollEventLimit() {
		state.events = state.events[len(state.events)-pollEventLimit():]
	}
	for _, w := range state.waiters {
		close(w)
	}
	state.waiters = nil
}

// PollEvents 返回 last 之后的事件；无事件时等待至多 wait 或新事件到达。
// 返回事件列表与当前最新序号。
func (h *Hub) PollEvents(userID, last int64, wait time.Duration) ([]storedEvent, int64) {
	// 多实例部署时从共享日志拉取，保证跨实例一致
	if bus := h.GetBus(); bus != nil {
		events, seq, err := bus.Poll(context.Background(), userID, last, wait)
		if err == nil {
			return events, seq
		}
		log.Printf("[hub] redis poll failed, fallback to memory: %v", err)
	}

	h.mu.Lock()
	state, ok := h.polls[userID]
	if !ok {
		if h.polls == nil {
			h.polls = make(map[int64]*pollState)
		}
		state = &pollState{}
		h.polls[userID] = state
	}
	if events := afterSeq(state.events, last); len(events) > 0 {
		seq := state.seq
		h.mu.Unlock()
		return events, seq
	}
	ch := make(chan struct{})
	state.waiters = append(state.waiters, ch)
	h.mu.Unlock()

	timer := time.NewTimer(wait)
	defer timer.Stop()
	select {
	case <-ch:
	case <-timer.C:
	}

	h.mu.Lock()
	defer h.mu.Unlock()
	return afterSeq(state.events, last), state.seq
}

// afterSeq 过滤出序号大于 last 的事件。
func afterSeq(events []storedEvent, last int64) []storedEvent {
	var out []storedEvent
	for _, e := range events {
		if e.Seq > last {
			out = append(out, e)
		}
	}
	return out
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
