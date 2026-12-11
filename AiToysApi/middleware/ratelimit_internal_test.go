package middleware

import (
	"testing"
	"time"
)

// TestPruneRemovesIdleEntries 空闲超时的条目应被清理。
func TestPruneRemovesIdleEntries(t *testing.T) {
	rl := NewRateLimiter(10, 10)
	rl.Allow("idle")
	rl.Allow("active")

	now := time.Now()
	rl.mu.Lock()
	rl.limiters["idle"].lastSeen = now.Add(-2 * limiterIdleTTL)
	rl.lastPrune = now.Add(-2 * limiterPruneInterval)
	rl.pruneLocked(now)
	_, idleExists := rl.limiters["idle"]
	_, activeExists := rl.limiters["active"]
	total := len(rl.limiters)
	rl.mu.Unlock()

	if idleExists {
		t.Fatal("空闲条目应被清理")
	}
	if !activeExists || total != 1 {
		t.Fatalf("活跃条目不应被清理, 剩余 %d", total)
	}
}

// TestPruneRespectsInterval 未到清理间隔时不应遍历清理。
func TestPruneRespectsInterval(t *testing.T) {
	rl := NewRateLimiter(10, 10)
	rl.Allow("idle")

	now := time.Now()
	rl.mu.Lock()
	rl.limiters["idle"].lastSeen = now.Add(-2 * limiterIdleTTL)
	rl.pruneLocked(now) // lastPrune 刚初始化，不清理
	_, exists := rl.limiters["idle"]
	rl.mu.Unlock()

	if !exists {
		t.Fatal("未到清理间隔不应清理")
	}
}
