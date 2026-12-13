package handler

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"sync/atomic"
	"time"

	"aitoys/aitoysapi/hub"
	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/manage/config"

	"github.com/gin-gonic/gin"
	"github.com/gorilla/websocket"
)

// WebSocket 时间与大小参数由 limits 配置提供。
func wsReadTimeout() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.WSReadTimeoutSeconds) * time.Second
}

func wsWriteTimeout() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.WSWriteTimeoutSeconds) * time.Second
}

func wsMaxMsgSize() int64 {
	return int64(config.GetConfigManager().LimitsConfig.WSMaxMsgSize)
}

func wsPollWait() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.WSPollWaitSeconds) * time.Second
}

// allowedOrigins 从环境变量读取 WS 允许的来源（逗号分隔）。
// 未配置时只允许同源（无 Origin 头，如原生客户端）。
func allowedOrigins() map[string]struct{} {
	raw := os.Getenv("WS_ALLOWED_ORIGINS")
	if strings.TrimSpace(raw) == "" {
		return nil
	}
	set := make(map[string]struct{})
	for _, o := range strings.Split(raw, ",") {
		if o = strings.TrimSpace(o); o != "" {
			set[o] = struct{}{}
		}
	}
	return set
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin: func(r *http.Request) bool {
		origin := r.Header.Get("Origin")
		if origin == "" {
			return true
		}
		allowed := allowedOrigins()
		if allowed == nil {
			return false
		}
		_, ok := allowed[origin]
		return ok
	},
}

// SyncHandler WebSocket 同步事件处理器
type SyncHandler struct {
	// tokens 为 nil 时不鉴权（仅测试场景）。
	tokens *jwt.TokenManager
}

// NewSyncHandler 创建 SyncHandler。
func NewSyncHandler(tokens *jwt.TokenManager) *SyncHandler {
	return &SyncHandler{tokens: tokens}
}

// incomingMsg 解析客户端发来的 JSON 消息
type incomingMsg struct {
	Type    string          `json:"type"`
	Payload json.RawMessage `json:"payload,omitempty"`
}

// authenticate 从 ?token= 解析用户身份。
// 未配置令牌管理器时返回 0（测试场景）。
func (h *SyncHandler) authenticate(c *gin.Context) (int64, bool) {
	if h.tokens == nil {
		return 0, true
	}
	raw := strings.TrimSpace(c.Query("token"))
	if raw == "" {
		return 0, false
	}
	claims, err := h.tokens.ParseAccess(raw)
	if err != nil {
		return 0, false
	}
	return claims.UserID(), true
}

// ServeWs 将 HTTP 连接升级为 WebSocket，开始读/写 pump。
// 用户身份在升级前由令牌确定，不接受客户端自报。
func (h *SyncHandler) ServeWs(c *gin.Context) {
	userID, ok := h.authenticate(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"code": 40101, "message": "未授权"})
		return
	}

	conn, err := upgrader.Upgrade(c.Writer, c.Request, nil)
	if err != nil {
		log.Printf("[sync] WebSocket upgrade failed: %v", err)
		return
	}

	sess := &wsSession{
		conn: conn,
		done: make(chan struct{}),
	}
	if userID > 0 {
		sess.userID.Store(userID)
		hub.GetHub().Register(userID, conn)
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

	s.conn.SetReadLimit(wsMaxMsgSize())
	s.conn.SetReadDeadline(time.Now().Add(wsReadTimeout()))

	for {
		_, raw, err := s.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("[sync] read error: %v", err)
			}
			return
		}

		// 收到任何消息即刷新读超时
		s.conn.SetReadDeadline(time.Now().Add(wsReadTimeout()))

		var msg incomingMsg
		if err := json.Unmarshal(raw, &msg); err != nil {
			continue
		}

		switch msg.Type {
		case "ping":
			s.writePong()

		case "subscribe":
			uid := s.userID.Load()
			if uid <= 0 {
				log.Printf("[sync] subscribe without authenticated user")
				continue
			}
			log.Printf("[sync] user %d subscribed", uid)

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

	ticker := time.NewTicker(time.Duration(config.GetConfigManager().LimitsConfig.WSHeartbeatSeconds) * time.Second)
	defer ticker.Stop()

	attachTicker := time.NewTicker(time.Duration(config.GetConfigManager().LimitsConfig.PollRetryMs) * time.Millisecond)
	defer attachTicker.Stop()

	// Hub send channel（收到 subscribe 后会写入 session）
	var sendCh <-chan []byte

	for {
		select {
		case <-s.done:
			return

		case <-ticker.C:
			s.conn.SetWriteDeadline(time.Now().Add(wsWriteTimeout()))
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
			s.conn.SetWriteDeadline(time.Now().Add(wsWriteTimeout()))
			if err := s.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
				log.Printf("[sync] business msg write failed: %v", err)
				return
			}
		}
	}
}

// writePong 立即回复 pong（text 帧，携带 JSON body）
func (s *wsSession) writePong() {
	s.conn.SetWriteDeadline(time.Now().Add(wsWriteTimeout()))
	if err := s.conn.WriteJSON(map[string]string{"type": "pong"}); err != nil {
		log.Printf("[sync] pong write failed: %v", err)
	}
}

// ServeWsHTTP HTTP 长轮询降级端点（Web 平台 WS 不可用时的 fallback）
// 客户端以 ?last=N 传已收到的最大序号，服务器阻塞直到有新事件或超时。
func (h *SyncHandler) ServeWsHTTP(c *gin.Context) {
	userID, ok := h.authenticate(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"code": 40101, "message": "未授权"})
		return
	}

	last, _ := strconv.ParseInt(c.Query("last"), 10, 64)

	if userID <= 0 {
		c.JSON(http.StatusOK, gin.H{
			"code": 0,
			"data": gin.H{"events": []any{}, "last": last, "serverTime": time.Now().UnixMilli()},
		})
		return
	}

	events, seq := hub.GetHub().PollEvents(userID, last, wsPollWait())
	c.JSON(http.StatusOK, gin.H{
		"code": 0,
		"data": gin.H{
			"events":     events,
			"last":       seq,
			"serverTime": time.Now().UnixMilli(),
		},
	})
}
