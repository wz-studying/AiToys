package middleware

import (
	"context"
	"net/http"
	"time"

	"aitoys/aitoysapi/manage/config"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
)

// 令牌桶脚本：多实例共享额度，单次调用原子完成取桶与扣减。
// KEYS[1] 计数键；ARGV[1] 每秒补充令牌数；ARGV[2] 桶容量；ARGV[3] 当前毫秒时间戳。
var tokenBucketScript = redis.NewScript(`
local key = KEYS[1]
local rate = tonumber(ARGV[1])
local burst = tonumber(ARGV[2])
local now = tonumber(ARGV[3])

local data = redis.call('HMGET', key, 'tokens', 'ts')
local tokens = tonumber(data[1])
local ts = tonumber(data[2])
if tokens == nil then
  tokens = burst
  ts = now
end

local delta = math.max(0, now - ts) / 1000.0
tokens = math.min(burst, tokens + delta * rate)

local allowed = 0
if tokens >= 1 then
  allowed = 1
  tokens = tokens - 1
end

redis.call('HMSET', key, 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', key, math.ceil(burst / rate * 1000) + 1000)
return allowed
`)

// redisLimiterTimeout 单次限流查询超时，由配置提供。
func redisLimiterTimeout() time.Duration {
	return time.Duration(config.GetConfigManager().ServerConfig.RateLimitRedisTimeoutMs) * time.Millisecond
}

// RedisRateLimiter 基于 Redis 的分布式令牌桶，多实例共享额度。
type RedisRateLimiter struct {
	client *redis.Client
	rps    float64
	burst  int
}

// NewRedisRateLimiter 创建分布式限流器。
func NewRedisRateLimiter(client *redis.Client, rps float64, burst int) *RedisRateLimiter {
	if rps <= 0 {
		rps = 100
	}
	if burst <= 0 {
		burst = int(rps)
	}
	return &RedisRateLimiter{client: client, rps: rps, burst: burst}
}

// Allow 判断客户端是否允许通过。
func (rl *RedisRateLimiter) Allow(clientKey string) bool {
	ctx, cancel := context.WithTimeout(context.Background(), redisLimiterTimeout())
	defer cancel()

	res, err := tokenBucketScript.Run(ctx, rl.client,
		[]string{"ratelimit:" + clientKey},
		rl.rps, rl.burst, time.Now().UnixMilli(),
	).Int()
	if err != nil {
		// Redis 异常时放行，避免限流组件拖垮全部请求
		return true
	}
	return res == 1
}

// Middleware 限流中间件，语义与内存版一致。
func (rl *RedisRateLimiter) Middleware() gin.HandlerFunc {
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
