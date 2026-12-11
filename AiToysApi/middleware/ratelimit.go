package middleware

import (
	"net/http"
	"sync"

	"github.com/gin-gonic/gin"
	"golang.org/x/time/rate"
)

// 限流相关常量。
const (
	// RateLimitCode 触发限流时返回的业务码。
	RateLimitCode = 42900
)

// RateLimiter 按客户端 IP 的令牌桶限流器。
//
// 使用成熟依赖 golang.org/x/time/rate 实现令牌桶算法，
// 每个客户端 IP 一个独立限流器，避免单个客户端拖垮整体。
type RateLimiter struct {
	mu       sync.Mutex
	limiters map[string]*rate.Limiter
	rate     rate.Limit
	burst    int
}

// NewRateLimiter 创建限流器。
//
// rps 为每秒允许的请求数，burst 为允许的突发请求数。
func NewRateLimiter(rps float64, burst int) *RateLimiter {
	if rps <= 0 {
		rps = 100
	}
	if burst <= 0 {
		burst = int(rps)
	}
	return &RateLimiter{
		limiters: make(map[string]*rate.Limiter),
		rate:     rate.Limit(rps),
		burst:    burst,
	}
}

// Allow 判断某客户端当前是否允许通过。
func (rl *RateLimiter) Allow(clientKey string) bool {
	rl.mu.Lock()
	defer rl.mu.Unlock()

	limiter, ok := rl.limiters[clientKey]
	if !ok {
		limiter = rate.NewLimiter(rl.rate, rl.burst)
		rl.limiters[clientKey] = limiter
	}
	return limiter.Allow()
}

// Middleware 返回限流中间件。
//
// 超过限流阈值的请求返回 HTTP 429 + 业务码 42900。
func (rl *RateLimiter) Middleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !rl.Allow(c.ClientIP()) {
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{
				"code":    RateLimitCode,
				"message": "请求过于频繁，请稍后再试",
			})
			return
		}
		c.Next()
	}
}
