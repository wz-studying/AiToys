package cache

import (
	"testing"
	"time"
)

// TestTTLGetSet 写入后未过期可读到。
func TestTTLGetSet(t *testing.T) {
	c := NewTTL(10)
	c.Set("k", "v", time.Minute)

	got, ok := c.Get("k")
	if !ok || got != "v" {
		t.Fatalf("应读到缓存值: %v %v", got, ok)
	}
}

// TestTTLExpired 过期后读不到。
func TestTTLExpired(t *testing.T) {
	c := NewTTL(10)
	c.Set("k", "v", time.Millisecond)
	time.Sleep(5 * time.Millisecond)

	if _, ok := c.Get("k"); ok {
		t.Fatal("过期条目不应命中")
	}
}

// TestTTLEviction 条目超上限时不应无限增长。
func TestTTLEviction(t *testing.T) {
	c := NewTTL(2)
	c.Set("a", 1, time.Minute)
	c.Set("b", 2, time.Minute)
	c.Set("c", 3, time.Minute)

	c.mu.RLock()
	size := len(c.items)
	c.mu.RUnlock()
	if size > 2 {
		t.Fatalf("条目数超上限: %d", size)
	}
}
