// Package cache 进程内 TTL 缓存，用于读多写少的统计结果。
package cache

import (
	"sync"
	"time"
)

type entry struct {
	value     any
	expiresAt time.Time
}

// TTL 带过期时间的并发安全缓存。
type TTL struct {
	mu      sync.RWMutex
	items   map[string]entry
	maxKeys int
}

// NewTTL 创建缓存，maxKeys 限制条目上限，超出时剔除已过期项。
func NewTTL(maxKeys int) *TTL {
	return &TTL{items: make(map[string]entry), maxKeys: maxKeys}
}

// Get 读取未过期的值。
func (c *TTL) Get(key string) (any, bool) {
	c.mu.RLock()
	e, ok := c.items[key]
	c.mu.RUnlock()
	if !ok || !e.expiresAt.After(time.Now()) {
		return nil, false
	}
	return e.value, true
}

// Set 写入值并设置存活时间。
func (c *TTL) Set(key string, value any, ttl time.Duration) {
	now := time.Now()
	c.mu.Lock()
	defer c.mu.Unlock()

	if len(c.items) >= c.maxKeys {
		for k, e := range c.items {
			if !e.expiresAt.After(now) {
				delete(c.items, k)
			}
		}
		// 仍然满则丢弃最旧的一条，防止无界增长
		if len(c.items) >= c.maxKeys {
			oldestKey := ""
			var oldest time.Time
			for k, e := range c.items {
				if oldestKey == "" || e.expiresAt.Before(oldest) {
					oldestKey, oldest = k, e.expiresAt
				}
			}
			delete(c.items, oldestKey)
		}
	}

	c.items[key] = entry{value: value, expiresAt: now.Add(ttl)}
}
