package hub

import (
	"encoding/json"
	"sync"
	"testing"
	"time"
)

// newTestHub 创建一个独立的 Hub 实例（避免依赖全局单例的测试间干扰）。
func newTestHub() *Hub {
	return &Hub{sessions: make(map[int64]*wsSession)}
}

// TestHubBroadcastOfflineUser 离线用户广播应静默忽略，不 panic、不阻塞。
func TestHubBroadcastOfflineUser(t *testing.T) {
	h := newTestHub()

	done := make(chan struct{})
	go func() {
		defer close(done)
		h.Broadcast(9999, EventDeviceStatus, map[string]interface{}{"deviceId": 1})
	}()

	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("离线用户广播发生阻塞")
	}
}

// TestHubRegisterAndBroadcast 注册连接后广播应成功投递。
//
// 注意：Hub 的 send channel 是无缓冲的，Broadcast 采用 select+default 非阻塞投递，
// 因此只有在已有接收方就绪时消息才会真正送达。测试需先启动读取方。
func TestHubRegisterAndBroadcast(t *testing.T) {
	h := newTestHub()

	// 注册一个虚拟连接（nil conn 即可，测试只关心 channel 投递）
	h.Register(1001, nil)

	ch, ok := h.GetSendChan(1001)
	if !ok {
		t.Fatal("注册后应能获取 send channel")
	}

	received := make(chan []byte, 1)
	go func() {
		received <- <-ch
	}()

	// 等待接收方就绪
	time.Sleep(50 * time.Millisecond)

	h.Broadcast(1001, EventDeviceBattery, map[string]interface{}{"battery": 88})

	select {
	case raw := <-received:
		var evt wsEvent
		if err := json.Unmarshal(raw, &evt); err != nil {
			t.Fatalf("广播消息不是合法 JSON: %v, raw=%s", err, raw)
		}
		if evt.Type != EventDeviceBattery {
			t.Fatalf("事件类型不匹配: 期望 %s, 实际 %s", EventDeviceBattery, evt.Type)
		}
		if evt.Payload["battery"] != float64(88) {
			t.Fatalf("payload 不匹配: %v", evt.Payload)
		}
	case <-time.After(time.Second):
		t.Fatal("广播消息未送达")
	}
}

// TestHubRegisterReplacesOldSession 同一 userId 重复注册应替换旧连接，旧 channel 被关闭。
func TestHubRegisterReplacesOldSession(t *testing.T) {
	h := newTestHub()

	h.Register(2002, nil)
	oldCh, ok := h.GetSendChan(2002)
	if !ok {
		t.Fatal("首次注册应成功")
	}

	h.Register(2002, nil)
	newCh, ok := h.GetSendChan(2002)
	if !ok {
		t.Fatal("二次注册应成功")
	}

	// 旧 channel 应已被关闭
	select {
	case _, open := <-oldCh:
		if open {
			t.Fatal("旧 session 的 channel 应被关闭")
		}
	case <-time.After(time.Second):
		t.Fatal("旧 session 的 channel 未被关闭")
	}

	// 新 channel 应仍可用
	select {
	case _, open := <-newCh:
		if !open {
			t.Fatal("新 session 的 channel 不应被关闭")
		}
	default:
	}
}

// TestHubUnregister 注销后 session 应被移除。
func TestHubUnregister(t *testing.T) {
	h := newTestHub()

	h.Register(3003, nil)
	if h.SessionCount() != 1 {
		t.Fatalf("注册后在线数应为 1, 实际 %d", h.SessionCount())
	}

	h.Unregister(3003)
	if h.SessionCount() != 0 {
		t.Fatalf("注销后在线数应为 0, 实际 %d", h.SessionCount())
	}
	if _, ok := h.GetSendChan(3003); ok {
		t.Fatal("注销后不应再能获取 send channel")
	}
}

// TestHubUnregisterNonExistent 注销不存在的用户不应 panic。
func TestHubUnregisterNonExistent(t *testing.T) {
	h := newTestHub()
	h.Unregister(123456)
	if h.SessionCount() != 0 {
		t.Fatalf("在线数应为 0, 实际 %d", h.SessionCount())
	}
}

// TestHubBroadcastToUsers 批量广播应覆盖所有目标用户。
func TestHubBroadcastToUsers(t *testing.T) {
	h := newTestHub()

	ids := []int64{1, 2, 3}
	for _, id := range ids {
		h.Register(id, nil)
	}

	// 无缓冲 channel：先让每个用户都有就绪的接收方
	received := make(map[int64]chan []byte, len(ids))
	for _, id := range ids {
		ch, ok := h.GetSendChan(id)
		if !ok {
			t.Fatalf("用户 %d 应在线", id)
		}
		out := make(chan []byte, 1)
		received[id] = out
		go func(c chan []byte, dst chan []byte) {
			dst <- <-c
		}(ch, out)
	}

	time.Sleep(50 * time.Millisecond)

	h.BroadcastToUsers(ids, EventPointsChanged, map[string]interface{}{"points": 10})

	for _, id := range ids {
		select {
		case raw := <-received[id]:
			if len(raw) == 0 {
				t.Fatalf("用户 %d 收到空消息", id)
			}
		case <-time.After(time.Second):
			t.Fatalf("用户 %d 未收到广播", id)
		}
	}
}

// TestHubBroadcastNonBlocking 无接收方时广播不应阻塞（send channel 无缓冲）。
func TestHubBroadcastNonBlocking(t *testing.T) {
	h := newTestHub()
	h.Register(4004, nil)

	// 无消费者情况下连续广播，select default 分支应立即跳过
	done := make(chan struct{})
	go func() {
		defer close(done)
		for i := 0; i < 100; i++ {
			h.Broadcast(4004, EventDialogueNew, map[string]interface{}{"i": i})
		}
	}()

	select {
	case <-done:
	case <-time.After(3 * time.Second):
		t.Fatal("无消费者时广播发生阻塞")
	}
}

// TestHubConcurrentRegisterUnregister 并发注册/注销/广播下的数据一致性（配合 -race 使用）。
func TestHubConcurrentRegisterUnregister(t *testing.T) {
	h := newTestHub()

	const workers = 50
	const rounds = 20

	var wg sync.WaitGroup
	for w := 0; w < workers; w++ {
		wg.Add(1)
		go func(worker int) {
			defer wg.Done()
			userID := int64(worker % 10)
			for r := 0; r < rounds; r++ {
				h.Register(userID, nil)
				h.Broadcast(userID, EventHabitCreated, map[string]interface{}{"r": r})
				h.GetSendChan(userID)
				h.SessionCount()
				if r%3 == 0 {
					h.Unregister(userID)
				}
			}
		}(w)
	}

	wg.Wait()
}

// TestHubSessionCount 注册多个不同用户后在线数应准确。
func TestHubSessionCount(t *testing.T) {
	h := newTestHub()
	for i := int64(1); i <= 25; i++ {
		h.Register(i, nil)
	}
	if got := h.SessionCount(); got != 25 {
		t.Fatalf("在线数不匹配: 期望 25, 实际 %d", got)
	}
}

// TestGetHubSingleton 全局单例应始终返回同一实例。
func TestGetHubSingleton(t *testing.T) {
	a := GetHub()
	b := GetHub()
	if a != b {
		t.Fatal("GetHub 应返回同一单例实例")
	}
}

// TestHubEventTypeConstants 校验事件类型常量取值符合 sync.md 约定。
func TestHubEventTypeConstants(t *testing.T) {
	cases := map[EventType]string{
		EventPong:           "pong",
		EventDeviceStatus:   "device:status",
		EventDeviceBattery:  "device:battery",
		EventDeviceActivity: "device:activity",
		EventHabitCompleted: "habit:completed",
		EventHabitCreated:   "habit:created",
		EventHabitUpdated:   "habit:updated",
		EventHabitDeleted:   "habit:deleted",
		EventDialogueNew:    "dialogue:new",
		EventMedalUnlocked:  "medal:unlocked",
		EventPointsChanged:  "points:changed",
	}
	for got, want := range cases {
		if string(got) != want {
			t.Fatalf("事件类型常量不匹配: 期望 %s, 实际 %s", want, got)
		}
	}
}
