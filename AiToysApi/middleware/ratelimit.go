package middleware

import (
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

// 限流相关常量。
const (
	// RateLimitCode 触发限流时返回的业务码。
	RateLimitCode = 42900
)

// limiterIdleTTL 条目空闲多久后清理。
const limiterIdleTTL = 10 * time.Minute

// limiterPruneInterval 两次清理的最小间隔。
const limiterPruneInterval = time.Minute

type limiterEntry struct {
	limiter  *rate.Limiter
	lastSeen time.Time
}

type RateLimiter struct {
	mu        sync.Mutex
	limiters  map[string]*limiterEntry
	rate      rate.Limit
	burst     int
	lastPrune time.Time
}

func NewRateLimiter(rps float64, burst int) *RateLimiter {
	if rps <= 0 {
		rps = 100
	}
	if burst <= 0 {
		burst = int(rps)
	}
	return &RateLimiter{
		limiters:  make(map[string]*limiterEntry),
		rate:      rate.Limit(rps),
		burst:     burst,
		lastPrune: time.Now(),
	}
}

// Allow 判断某客户端当前是否允许通过。
func (rl *RateLimiter) Allow(clientKey string) bool {
	now := time.Now()

	rl.mu.Lock()
	defer rl.mu.Unlock()

	rl.pruneLocked(now)

	entry, ok := rl.limiters[clientKey]
	if !ok {
		entry = &limiterEntry{limiter: rate.NewLimiter(rl.rate, rl.burst)}
		rl.limiters[clientKey] = entry
	}
	entry.lastSeen = now
	return entry.limiter.Allow()
}

// pruneLocked 清理长时间未使用的条目，避免 map 无限增长。
func (rl *RateLimiter) pruneLocked(now time.Time) {
	if now.Sub(rl.lastPrune) < limiterPruneInterval {
		return
	}
	for key, entry := range rl.limiters {
		if now.Sub(entry.lastSeen) > limiterIdleTTL {
			delete(rl.limiters, key)
		}
	}
	rl.lastPrune = now
}

func (rl *RateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !rl.Allow(clientKey(c)) {
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"code":    RateLimitCode,
				"message": "请求过于频繁，请稍后再试",
			})
			return
		}
		c.Next()
	}
}

// clientKey 已鉴权按用户限流，未鉴权退回客户端 IP。
func clientKey(c *gin.Context) string {
	if v, ok := c.Get(ContextUserIDKey); ok {
		if uid, ok := v.(int64); ok && uid > 0 {
			return "user:" + strconv.FormatInt(uid, 10)
		}
	}
	return "ip:" + c.ClientIP()
}
