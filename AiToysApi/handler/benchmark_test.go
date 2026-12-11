package handler_test

import (
	"net/http"
	"testing"

	"aitoys/aitoysapi/hub"
	"aitoys/aitoysapi/internal/testutil"
)

// newTestAppB 创建供基准测试使用的测试应用。
func newTestAppB(b *testing.B) *testutil.TestEngine {
	b.Helper()
	te := testutil.NewTestEngine(b).WithRecovery()
	svc := testutil.NewRoutedServices(te.Mock.GORM)
	testutil.RegisterRoutes(te.Engine, svc)
	return te
}

// BenchmarkHealthEndpoint 基准测试：健康检查接口吞吐。
func BenchmarkHealthEndpoint(b *testing.B) {
	te := newTestAppB(b)

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		resp := te.Do(http.MethodGet, "/health", nil)
		if resp.Code != http.StatusOK {
			b.Fatalf("状态码异常: %d", resp.Code)
		}
	}
}

// BenchmarkGetProducts 基准测试：商品列表接口（纯内存）。
func BenchmarkGetProducts(b *testing.B) {
	te := newTestAppB(b)

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		resp := te.Do(http.MethodGet, "/api/v1/points/products", nil)
		if resp.Code != http.StatusOK {
			b.Fatalf("状态码异常: %d", resp.Code)
		}
	}
}

// BenchmarkSyncPoll 基准测试：长轮询降级端点。
func BenchmarkSyncPoll(b *testing.B) {
	te := newTestAppB(b)

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		resp := te.Do(http.MethodGet, "/api/v1/sync/poll", nil)
		if resp.Code != http.StatusOK {
			b.Fatalf("状态码异常: %d", resp.Code)
		}
	}
}

// BenchmarkHubBroadcast 基准测试：Hub 单用户事件广播。
func BenchmarkHubBroadcast(b *testing.B) {
	h := hub.GetHub()
	const userID = 777001

	h.Register(userID, nil)
	defer h.Unregister(userID)

	payload := map[string]interface{}{
		"points":   100,
		"total":    500,
		"childId":  int64(100),
		"message":  "积分变动",
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		h.Broadcast(userID, hub.EventPointsChanged, payload)
	}
}

// BenchmarkHubBroadcastToUsers 基准测试：Hub 批量广播（100 个用户）。
func BenchmarkHubBroadcastToUsers(b *testing.B) {
	h := hub.GetHub()

	const userCount = 100
	userIDs := make([]int64, 0, userCount)
	for i := 1; i <= userCount; i++ {
		uid := int64(777100 + i)
		h.Register(uid, nil)
		userIDs = append(userIDs, uid)
	}
	defer func() {
		for _, uid := range userIDs {
			h.Unregister(uid)
		}
	}()

	payload := map[string]interface{}{"points": 100}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		h.BroadcastToUsers(userIDs, hub.EventPointsChanged, payload)
	}
}

// BenchmarkHubRegisterUnregister 基准测试：Hub 连接注册与注销。
func BenchmarkHubRegisterUnregister(b *testing.B) {
	h := hub.GetHub()
	const userID = 777999

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		h.Register(userID, nil)
		h.Unregister(userID)
	}
}

// BenchmarkHubSessionCount 基准测试：Hub 在线会话数查询。
func BenchmarkHubSessionCount(b *testing.B) {
	h := hub.GetHub()
	for i := 1; i <= 50; i++ {
		h.Register(int64(778000+i), nil)
	}
	defer func() {
		for i := 1; i <= 50; i++ {
			h.Unregister(int64(778000 + i))
		}
	}()

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		_ = h.SessionCount()
	}
}
