package handler

import (
	"encoding/json"
	"log"
	"net/http"
	"time"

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
	}

	go sess.writePump()
	sess.readPump()

	// readPump 退出后 cleanup
	close(sess.done)
	conn.Close()
}

// wsSession WebSocket 连接会话状态
type wsSession struct {
	conn *websocket.Conn
	done chan struct{}
}

// readPump 处理客户端消息：ping→pong；超时/异常时退出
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
		// 未来扩展：客户端主动订阅 childId 等
		// case "subscribe": ...
		default:
			log.Printf("[sync] unknown msg type: %s", msg.Type)
		}
	}
}

// writePump 处理服务端主动推送（心跳 + 业务事件）
// 当前仅心跳，每 30s 发一次 ping；业务推送通过 broadcastCh 注入
func (s *wsSession) writePump() {
	defer func() {
		if r := recover(); r != nil {
			log.Printf("[sync] writePump panic recovered: %v", r)
		}
	}()

	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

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
