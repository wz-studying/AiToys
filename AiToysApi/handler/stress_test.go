package handler_test

import (
	"database/sql/driver"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"aitoys/aitoysapi/hub"
	"aitoys/aitoysapi/internal/testutil"

	"github.com/gorilla/websocket"
)

func TestConcurrentHealthRequests(t *testing.T) {
	te := newTestApp(t)

	const concurrency = 100
	const perWorker = 20

	var wg sync.WaitGroup
	var failures int64

	for w := 0; w < concurrency; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < perWorker; i++ {
				resp := te.Do(http.MethodGet, "/health", nil)
				if resp.Code != http.StatusOK {
					atomic.AddInt64(&failures, 1)
				}
			}
		}()
	}

	wg.Wait()

	if failures != 0 {
		t.Fatalf("并发请求失败数: %d", failures)
	}
}

// TestConcurrentPointsReads 并发读取积分接口。
func TestConcurrentPointsReads(t *testing.T) {
	te := newTestApp(t)

	const concurrency = 50

	var wg sync.WaitGroup
	var failures int64

	for w := 0; w < concurrency; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 10; i++ {
				// childOwner 先查儿童归属（当前令牌 userID=1）
				te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
					WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(100, 1)))
				te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
					WillReturnRows(testutil.Rows(testutil.PointsColumns,
						[]driver.Value{int64(1), int64(100), 500, 200, nil,
							time.Now(), nil, time.Now(), nil, nil}))

				resp := te.Do(http.MethodGet, "/api/v1/children/100/points", nil)
				if resp.Code != http.StatusOK {
					atomic.AddInt64(&failures, 1)
				}
			}
		}()
	}

	wg.Wait()

	if failures != 0 {
		t.Fatalf("并发请求失败数: %d", failures)
	}
}

func TestConcurrentUserRegistration(t *testing.T) {
	te := newTestApp(t)

	const concurrency = 40

	// 预先铺设足量的 SQL 期望
	for i := 0; i < concurrency; i++ {
		te.Mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "users" WHERE username`).
			WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(0)}))
		te.Mock.ExpectQueryLoose(`INSERT INTO "users"`).
			WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
				[]driver.Value{int64(1), time.Now(), time.Now()}))
	}

	var wg sync.WaitGroup
	var badResponses int64

	for w := 0; w < concurrency; w++ {
		wg.Add(1)
		go func(n int) {
			defer wg.Done()
			resp := te.Do(http.MethodPost, "/api/v1/users/register", map[string]any{
				"username": fmt.Sprintf("user_%d", n),
				"password": "password123",
			})
			body := resp.JSON()
			if _, ok := body["code"]; !ok {
				atomic.AddInt64(&badResponses, 1)
			}
		}(w)
	}

	wg.Wait()

	if badResponses != 0 {
		t.Fatalf("响应结构异常数: %d", badResponses)
	}
}

// TestConcurrentHubBroadcast 大量并发广播下 Hub 不应 panic 或数据竞争。
func TestConcurrentHubBroadcast(t *testing.T) {
	const users = 50
	const publishers = 20
	const messagesPerPublisher = 50

	// 清理全局 Hub 状态
	h := hub.GetHub()

	// 为每个用户注册连接并保持接收方就绪
	for i := 1; i <= users; i++ {
		h.Register(int64(i), nil)
	}

	var wg sync.WaitGroup
	for p := 0; p < publishers; p++ {
		wg.Add(1)
		go func(publisher int) {
			defer wg.Done()
			for m := 0; m < messagesPerPublisher; m++ {
				target := int64((publisher*messagesPerPublisher+m)%users + 1)
				h.Broadcast(target, hub.EventPointsChanged, map[string]interface{}{
					"publisher": publisher,
					"message":   m,
				})
			}
		}(p)
	}

	wg.Wait()

	// 清理
	for i := 1; i <= users; i++ {
		h.Unregister(int64(i))
	}
}

// TestConcurrentHubRegisterRace 并发注册同一用户 ID 不得触发数据竞争。
func TestConcurrentHubRegisterRace(t *testing.T) {
	h := hub.GetHub()
	defer h.Unregister(999)

	const workers = 50

	var wg sync.WaitGroup
	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			h.Register(999, nil)
			h.GetSendChan(999)
			h.SessionCount()
		}()
	}

	wg.Wait()
}

// TestWebSocketConnectAndPing 建立 WebSocket 连接并发送 ping，应收到 pong。
func TestWebSocketConnectAndPing(t *testing.T) {
	te := newTestApp(t)

	server := httptest.NewServer(te.Engine)
	defer server.Close()

	wsURL := "ws" + strings.TrimPrefix(server.URL, "http") + "/api/v1/sync?token=" + testutil.TestAccessToken(t, 1)

	conn, resp, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("WebSocket 连接失败: %v (resp=%v)", err, resp)
	}
	defer conn.Close()

	// 发送 ping
	if err := conn.WriteJSON(map[string]any{"type": "ping"}); err != nil {
		t.Fatalf("发送 ping 失败: %v", err)
	}

	// 读取 pong
	conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	_, msg, err := conn.ReadMessage()
	if err != nil {
		t.Fatalf("读取 pong 失败: %v", err)
	}
	if !strings.Contains(string(msg), "pong") {
		t.Fatalf("响应不是 pong: %s", msg)
	}
}

func TestWebSocketSubscribeAndBroadcast(t *testing.T) {
	te, tm := newAuthApp(t)
	const userID int64 = 8888

	server := httptest.NewServer(te.Engine)
	defer server.Close()

	token, err := tm.GenerateAccess(userID)
	if err != nil {
		t.Fatalf("签发令牌失败: %v", err)
	}
	wsURL := "ws" + strings.TrimPrefix(server.URL, "http") + "/api/v1/sync?token=" + token

	conn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("WebSocket 连接失败: %v", err)
	}
	defer conn.Close()

	// 订阅确认（userId 由服务端确定，payload 被忽略）
	if err := conn.WriteJSON(map[string]any{
		"type":    "subscribe",
		"payload": map[string]any{"userId": 1},
	}); err != nil {
		t.Fatalf("发送 subscribe 失败: %v", err)
	}

	// 等待 Hub 完成注册
	deadline := time.Now().Add(3 * time.Second)
	for time.Now().Before(deadline) {
		if _, ok := hub.GetHub().GetSendChan(userID); ok {
			break
		}
		time.Sleep(20 * time.Millisecond)
	}
	if _, ok := hub.GetHub().GetSendChan(userID); !ok {
		t.Fatal("订阅后应注册到令牌对应的用户")
	}

	// 从另一个 goroutine 推送事件，确保 writePump 有机会消费
	go func() {
		time.Sleep(200 * time.Millisecond)
		hub.GetHub().Broadcast(userID, hub.EventDeviceBattery, map[string]interface{}{"battery": 66})
	}()

	conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	_, msg, err := conn.ReadMessage()
	if err != nil {
		t.Fatalf("读取推送事件失败: %v", err)
	}
	if !strings.Contains(string(msg), "device:battery") {
		t.Fatalf("收到的事件不正确: %s", msg)
	}
}

// TestWebSocketRejectsNoToken 启用鉴权时无令牌的连接应被拒绝。
func TestWebSocketRejectsNoToken(t *testing.T) {
	te, _ := newAuthApp(t)

	server := httptest.NewServer(te.Engine)
	defer server.Close()

	wsURL := "ws" + strings.TrimPrefix(server.URL, "http") + "/api/v1/sync"
	_, resp, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err == nil {
		t.Fatal("无令牌不应建立连接")
	}
	if resp != nil && resp.StatusCode != http.StatusUnauthorized {
		t.Fatalf("状态码不匹配: 期望 401, 实际 %d", resp.StatusCode)
	}
}

// TestWebSocketInvalidSubscribe 非法 userId 的订阅应被忽略，不影响连接。
func TestWebSocketInvalidSubscribe(t *testing.T) {
	te := newTestApp(t)

	server := httptest.NewServer(te.Engine)
	defer server.Close()

	wsURL := "ws" + strings.TrimPrefix(server.URL, "http") + "/api/v1/sync?token=" + testutil.TestAccessToken(t, 1)

	conn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("WebSocket 连接失败: %v", err)
	}
	defer conn.Close()

	// 非法 userId（<= 0）
	if err := conn.WriteJSON(map[string]any{
		"type":    "subscribe",
		"payload": map[string]any{"userId": 0},
	}); err != nil {
		t.Fatalf("发送 subscribe 失败: %v", err)
	}

	// 连接应仍然可用
	time.Sleep(200 * time.Millisecond)
	if err := conn.WriteJSON(map[string]any{"type": "ping"}); err != nil {
		t.Fatalf("连接已失效: %v", err)
	}

	conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	_, msg, err := conn.ReadMessage()
	if err != nil {
		t.Fatalf("读取 pong 失败: %v", err)
	}
	if !strings.Contains(string(msg), "pong") {
		t.Fatalf("响应不是 pong: %s", msg)
	}
}

// TestWebSocketUnknownMessageType 未知消息类型应被忽略，连接保持可用。
func TestWebSocketUnknownMessageType(t *testing.T) {
	te := newTestApp(t)

	server := httptest.NewServer(te.Engine)
	defer server.Close()

	wsURL := "ws" + strings.TrimPrefix(server.URL, "http") + "/api/v1/sync?token=" + testutil.TestAccessToken(t, 1)

	conn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
	if err != nil {
		t.Fatalf("WebSocket 连接失败: %v", err)
	}
	defer conn.Close()

	if err := conn.WriteJSON(map[string]any{"type": "unknown_type"}); err != nil {
		t.Fatalf("发送未知类型消息失败: %v", err)
	}

	time.Sleep(200 * time.Millisecond)
	if err := conn.WriteJSON(map[string]any{"type": "ping"}); err != nil {
		t.Fatalf("连接已失效: %v", err)
	}

	conn.SetReadDeadline(time.Now().Add(5 * time.Second))
	_, msg, err := conn.ReadMessage()
	if err != nil {
		t.Fatalf("读取 pong 失败: %v", err)
	}
	if !strings.Contains(string(msg), "pong") {
		t.Fatalf("响应不是 pong: %s", msg)
	}
}

// TestWebSocketConcurrentConnections 大量并发 WS 连接与断开。
func TestWebSocketConcurrentConnections(t *testing.T) {
	te := newTestApp(t)

	server := httptest.NewServer(te.Engine)
	defer server.Close()

	const concurrency = 30
	token := testutil.TestAccessToken(t, 1)
	wsURL := "ws" + strings.TrimPrefix(server.URL, "http") + "/api/v1/sync?token=" + token

	var wg sync.WaitGroup
	var failures int64

	for i := 0; i < concurrency; i++ {
		wg.Add(1)
		go func(n int) {
			defer wg.Done()
			conn, _, err := websocket.DefaultDialer.Dial(wsURL, nil)
			if err != nil {
				atomic.AddInt64(&failures, 1)
				return
			}
			defer conn.Close()

			if err := conn.WriteJSON(map[string]any{"type": "ping"}); err != nil {
				atomic.AddInt64(&failures, 1)
				return
			}

			conn.SetReadDeadline(time.Now().Add(5 * time.Second))
			if _, _, err := conn.ReadMessage(); err != nil {
				atomic.AddInt64(&failures, 1)
			}
		}(i)
	}

	wg.Wait()

	if failures != 0 {
		t.Fatalf("WebSocket 并发失败数: %d", failures)
	}
}

// TestSustainedRequestThroughput 持续压测：连续发送大量请求，统计成功率与吞吐。
func TestSustainedRequestThroughput(t *testing.T) {
	te := newTestApp(t)

	const total = 2000

	start := time.Now()
	failures := 0

	for i := 0; i < total; i++ {
		resp := te.Do(http.MethodGet, "/health", nil)
		if resp.Code != http.StatusOK {
			failures++
		}
	}

	elapsed := time.Since(start)
	t.Logf("持续压测: %d 次请求耗时 %v, 吞吐 %.0f req/s", total, elapsed, float64(total)/elapsed.Seconds())

	if failures != 0 {
		t.Fatalf("压测失败数: %d", failures)
	}
}
