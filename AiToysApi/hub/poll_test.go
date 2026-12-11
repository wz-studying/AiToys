package hub

import (
	"testing"
	"time"
)

// TestPollEventsReplaysAfterSeq 序号之后的事件应被返回。
func TestPollEventsReplaysAfterSeq(t *testing.T) {
	h := &Hub{sessions: map[int64]*wsSession{}, polls: map[int64]*pollState{}}
	h.Broadcast(1, EventPointsChanged, map[string]interface{}{"v": 1})
	h.Broadcast(1, EventPointsChanged, map[string]interface{}{"v": 2})

	events, seq := h.PollEvents(1, 0, time.Millisecond)
	if len(events) != 2 || seq != 2 {
		t.Fatalf("期望 2 条事件, seq=2, 实际 %d 条, seq=%d", len(events), seq)
	}

	events, _ = h.PollEvents(1, 1, time.Millisecond)
	if len(events) != 1 || events[0].Seq != 2 {
		t.Fatalf("last=1 应只返回序号 2: %+v", events)
	}
}

// TestPollEventsWakesOnBroadcast 挂起期间的新事件应唤醒等待者。
func TestPollEventsWakesOnBroadcast(t *testing.T) {
	h := &Hub{sessions: map[int64]*wsSession{}, polls: map[int64]*pollState{}}

	go func() {
		time.Sleep(20 * time.Millisecond)
		h.Broadcast(2, EventHabitCompleted, nil)
	}()

	start := time.Now()
	events, seq := h.PollEvents(2, 0, 2*time.Second)
	if len(events) != 1 || seq != 1 {
		t.Fatalf("应收到 1 条事件: %+v seq=%d", events, seq)
	}
	if elapsed := time.Since(start); elapsed > time.Second {
		t.Fatalf("应被事件唤醒而非超时: %v", elapsed)
	}
}

// TestPollEventsTrimsHistory 超出上限的旧事件应被丢弃。
func TestPollEventsTrimsHistory(t *testing.T) {
	h := &Hub{sessions: map[int64]*wsSession{}, polls: map[int64]*pollState{}}
	for i := 0; i < pollEventLimit+10; i++ {
		h.Broadcast(3, EventDeviceStatus, nil)
	}

	h.mu.RLock()
	size := len(h.polls[3].events)
	h.mu.RUnlock()
	if size != pollEventLimit {
		t.Fatalf("事件日志应裁剪到 %d, 实际 %d", pollEventLimit, size)
	}

	events, _ := h.PollEvents(3, 0, time.Millisecond)
	if len(events) != pollEventLimit || events[0].Seq != 11 {
		t.Fatalf("应保留最新 %d 条, 首条序号 11: %d 条, 首条 %d", pollEventLimit, len(events), events[0].Seq)
	}
}
