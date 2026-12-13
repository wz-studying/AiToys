package middleware_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"sync"
	"testing"

	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
	"github.com/redis/go-redis/v9"
)

// liveRedisClient 连接本机 Redis，不可用时跳过测试。
func liveRedisClient(t *testing.T) *redis.Client {
	t.Helper()
	addr := os.Getenv("TEST_REDIS_ADDR")
	if addr == "" {
		addr = "localhost:6379"
	}
	client := redis.NewClient(&redis.Options{Addr: addr, Password: os.Getenv("TEST_REDIS_PASSWORD")})
	if err := client.Ping(context.Background()).Err(); err != nil {
		client.Close()
		t.Skipf("本机 Redis 不可用，跳过集成测试: %v", err)
	}
	t.Cleanup(func() { client.Close() })
	return client
}

// TestRedisRateLimiterBlocksOverBurst 超出突发额度应被限流。
func TestRedisRateLimiterBlocksOverBurst(t *testing.T) {
	client := liveRedisClient(t)
	key := "test-burst"
	t.Cleanup(func() { client.Del(context.Background(), "ratelimit:"+key) })

	rl := middleware.NewRedisRateLimiter(client, 1, 3)
	for i := 0; i < 3; i++ {
		if !rl.Allow(key) {
			t.Fatalf("第 %d 次应放行", i+1)
		}
	}
	if rl.Allow(key) {
		t.Fatal("超出突发额度应被限流")
	}
}

// TestRedisRateLimiterSharedAcrossInstances 两个实例共享同一额度。
func TestRedisRateLimiterSharedAcrossInstances(t *testing.T) {
	client := liveRedisClient(t)
	key := "test-shared"
	t.Cleanup(func() { client.Del(context.Background(), "ratelimit:"+key) })

	a := middleware.NewRedisRateLimiter(client, 1, 2)
	b := middleware.NewRedisRateLimiter(client, 1, 2)

	if !a.Allow(key) || !b.Allow(key) {
		t.Fatal("前两次应放行")
	}
	if a.Allow(key) {
		t.Fatal("共享额度耗尽后应被限流")
	}
}

// TestRedisRateLimiterMiddlewareBlocks 触发限流时返回 429。
func TestRedisRateLimiterMiddlewareBlocks(t *testing.T) {
	client := liveRedisClient(t)
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(middleware.NewRedisRateLimiter(client, 1, 2).Middleware())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	req := httptest.NewRequest(http.MethodGet, "/ping", nil)
	req.RemoteAddr = "127.0.0.1:12345"
	t.Cleanup(func() { client.Del(context.Background(), "ratelimit:ip:127.0.0.1") })

	for i := 0; i < 2; i++ {
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("第 %d 次应放行: %d", i+1, rec.Code)
		}
	}
	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)
	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("应返回 429, 实际 %d", rec.Code)
	}
}

// TestRedisRateLimiterConcurrent 并发调用不应产生额度超发。
func TestRedisRateLimiterConcurrent(t *testing.T) {
	client := liveRedisClient(t)
	key := "test-concurrent"
	t.Cleanup(func() { client.Del(context.Background(), "ratelimit:"+key) })

	rl := middleware.NewRedisRateLimiter(client, 1, 10)
	var wg sync.WaitGroup
	var mu sync.Mutex
	allowed := 0
	for i := 0; i < 20; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if rl.Allow(key) {
				mu.Lock()
				allowed++
				mu.Unlock()
			}
		}()
	}
	wg.Wait()

	if allowed > 10 {
		t.Fatalf("放行数超过突发额度: %d", allowed)
	}
}
