package hub_test

import (
	"testing"

	"aitoys/aitoysapi/hub"
)

// BenchmarkBroadcast 基准测试：单用户事件广播。
func BenchmarkBroadcast(b *testing.B) {
	h := hub.GetHub()
	const userID = 900001

	h.Register(userID, nil)
	defer h.Unregister(userID)

	payload := map[string]interface{}{
		"points":  100,
		"total":   500,
		"childId": int64(100),
		"message": "积分变动",
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		h.Broadcast(userID, hub.EventPointsChanged, payload)
	}
}

// BenchmarkBroadcastToUsers 基准测试：批量广播（100 用户）。
func BenchmarkBroadcastToUsers(b *testing.B) {
	h := hub.GetHub()

	const userCount = 100
	userIDs := make([]int64, 0, userCount)
	for i := 1; i <= userCount; i++ {
		uid := int64(900100 + i)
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

// BenchmarkRegisterUnregister 基准测试：连接注册与注销。
func BenchmarkRegisterUnregister(b *testing.B) {
	h := hub.GetHub()
	const userID = 900999

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		h.Register(userID, nil)
		h.Unregister(userID)
	}
}

// BenchmarkSessionCount 基准测试：在线会话数查询。
func BenchmarkSessionCount(b *testing.B) {
	h := hub.GetHub()
	for i := 1; i <= 50; i++ {
		h.Register(int64(901000+i), nil)
	}
	defer func() {
		for i := 1; i <= 50; i++ {
			h.Unregister(int64(901000 + i))
		}
	}()

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		_ = h.SessionCount()
	}
}

// BenchmarkGetSendChan 基准测试：获取推送 channel。
func BenchmarkGetSendChan(b *testing.B) {
	h := hub.GetHub()
	const userID = 902001

	h.Register(userID, nil)
	defer h.Unregister(userID)

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		if _, ok := h.GetSendChan(userID); !ok {
			b.Fatal("应存在推送 channel")
		}
	}
}
