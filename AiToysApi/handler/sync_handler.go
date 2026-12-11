package handler

import (
	"encoding/json"
	"log"
	"net/http"
	"sync/atomic"
	"time"

	"aitoys/aitoysapi/hub"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

const (
	// 读超时（客户端没发任何消息的容忍时间）
	wsReadTimeout = 60 * time.Second
	// 写超时（发消息的硬性超时）
	wsWriteTimeout = 10 * time.Second
	// 单条消息最大字节
	wsMaxMsgSize = 4096
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		// 开发环境允许任意 origin；生产环境建议限制
		return true
	},
}

// SyncHandler WebSocket 同步事件处理器
type SyncHandler struct{}

// NewSyncHandler 创建 SyncHandler
func NewSyncHandler() *SyncHandler {
	return &SyncHandler{}
}

// incomingMsg 解析客户端发来的 JSON 消息
type incomingMsg struct {
	Type    string          `json:"type"`
	Payload json.RawMessage `json:"payload,omitempty"`
}

// subscribePayload 客户端订阅消息 payload
type subscribePayload struct {
	UserID int64 `json:"userId"`
}

// ServeWs 将 HTTP 连接升级为 WebSocket，开始读/写 pump
func (h *SyncHandler) ServeWs(c *gin.Context) {
	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("[sync] WebSocket upgrade failed: %v", err)
		return
	}

	sess := &wsSession{
		conn: conn,
		done: make(chan struct{}),
		// userID 初始为 0，收到 subscribe 后更新
	}

	go sess.writePump()
	sess.readPump()

	// readPump 退出后 cleanup
	close(sess.done)
	if uid := sess.userID.Load(); uid > 0 {
		hub.GetHub().Unregister(uid)
	}
	conn.Close()
}

// wsSession WebSocket 连接会话状态
type wsSession struct {
	conn *websocket.Conn
	done chan struct{}
	// userID 订阅的用户 ID。
	// readPump 写入、writePump 读取，使用 atomic 避免数据竞争。
	userID atomic.Int64
}

// readPump 处理客户端消息：ping→pong / subscribe→注册 Hub
func (s *wsSession) readPump() {
	defer func() {
		if r := recover(); r != nil {
			log.Printf("[sync] readPump panic recovered: %v", r)
		}
	}()

	s.conn.SetReadLimit(wsMaxMsgSize)
	s.conn.SetReadDeadline(time.Now().Add(wsReadTimeout))

	for {
		_, raw, err := s.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("[sync] read error: %v", err)
			}
			return
		}

		// 收到任何消息即刷新读超时
		s.conn.SetReadDeadline(time.Now().Add(wsReadTimeout))

		var msg incomingMsg
		if err := json.Unmarshal(raw, &msg); err != nil {
			continue
		}

		switch msg.Type {
		case "ping":
			s.writePong()

		case "subscribe":
			// 客户端上报自己的 userId，注册到 Hub
			var sub subscribePayload
			if err := json.Unmarshal(msg.Payload, &sub); err != nil {
				log.Printf("[sync] subscribe payload parse error: %v", err)
				continue
			}
			if sub.UserID <= 0 {
				log.Printf("[sync] invalid userId: %d", sub.UserID)
				continue
			}
			s.userID.Store(sub.UserID)
			hub.GetHub().Register(sub.UserID, s.conn)
			log.Printf("[sync] user %d subscribed", sub.UserID)

		default:
			log.Printf("[sync] unknown msg type: %s", msg.Type)
		}
	}
}

// writePump 处理服务端主动推送（心跳 + 业务事件）
// 心跳走 conn.WriteMessage；业务事件走 Hub send channel
func (s *wsSession) writePump() {
	defer func() {
		if r := recover(); r != nil {
			log.Printf("[sync] writePump panic recovered: %v", r)
		}
	}()

	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	// attachTicker 用于定期检查是否收到 subscribe（userID 变为非 0）。
	// 必须用 ticker 唤醒，而不能用 select 的 default 分支：
	// default 会让 select 立即返回，busy-spin 永远不会真正阻塞在 sendCh 上，
	// 导致 Hub 的非阻塞发送（无缓冲 channel）几乎总是被丢弃。
	attachTicker := time.NewTicker(50 * time.Millisecond)
	defer attachTicker.Stop()

	// Hub send channel（收到 subscribe 后会写入 session）
	var sendCh <-chan []byte

	for {
		select {
		case <-s.done:
			return

		case <-ticker.C:
			s.conn.SetWriteDeadline(time.Now().Add(wsWriteTimeout))
			if err := s.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				log.Printf("[sync] heartbeat write failed: %v", err)
				return
			}

		case <-attachTicker.C:
			// 定期检查是否刚收到 subscribe（userID 变为非 0）
			uid := s.userID.Load()
			if sendCh == nil && uid > 0 {
				if ch, ok := hub.GetHub().GetSendChan(uid); ok {
					sendCh = ch
					log.Printf("[sync] writePump attached to user %d", uid)
				}
			}

		case msg, ok := <-sendCh:
			// Hub send channel 已关闭（连接被替换或注销）
			if !ok {
				return
			}
			s.conn.SetWriteDeadline(time.Now().Add(wsWriteTimeout))
			if err := s.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
				log.Printf("[sync] business msg write failed: %v", err)
				return
			}
		}
	}
}

// writePong 立即回复 pong（text 帧，携带 JSON body）
func (s *wsSession) writePong() {
	s.conn.SetWriteDeadline(time.Now().Add(wsWriteTimeout))
	if err := s.conn.WriteJSON(map[string]string{"type": "pong"}); err != nil {
		log.Printf("[sync] pong write failed: %v", err)
	}
}

// ServeWsHTTP HTTP 长轮询降级端点（Web 平台 WS 不可用时的 fallback）
// 客户端以 ?last=N 传时间戳，服务器阻塞直到有新事件或超时
func (h *SyncHandler) ServeWsHTTP(c *gin.Context) {
	// 简化实现：立即返回成功，携带当前时间戳
	// 实际推送由前端轮询 /api/v1/sync/poll 替代
	c.JSON(http.StatusOK, gin.H{
		"code": 0,
		"data": gin.H{
			"serverTime": time.Now().UnixMilli(),
		},
	})
}
