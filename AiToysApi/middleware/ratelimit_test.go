package middleware_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
)

// TestRateLimiterAllowsWithinBurst 突发额度内的请求应全部放行。
func TestRateLimiterAllowsWithinBurst(t *testing.T) {
	rl := middleware.NewRateLimiter(1, 5)

	for i := 0; i < 5; i++ {
		if !rl.Allow("client-1") {
			t.Fatalf("第 %d 次请求不应被限流", i+1)
		}
	}
}

// TestRateLimiterBlocksOverBurst 超出突发额度应被限流。
func TestRateLimiterBlocksOverBurst(t *testing.T) {
	rl := middleware.NewRateLimiter(1, 3)

	for i := 0; i < 3; i++ {
		rl.Allow("client-1")
	}

	if rl.Allow("client-1") {
		t.Fatal("超出突发额度应被限流")
	}
}

// TestRateLimiterIsolatesClients 不同客户端的额度相互独立。
func TestRateLimiterIsolatesClients(t *testing.T) {
	rl := middleware.NewRateLimiter(1, 2)

	for i := 0; i < 2; i++ {
		rl.Allow("client-1")
	}

	if rl.Allow("client-1") {
		t.Fatal("client-1 应被限流")
	}
	if !rl.Allow("client-2") {
		t.Fatal("client-2 不应受 client-1 影响")
	}
}

// TestRateLimiterMiddlewareBlocks 触发限流时中间件应返回 429。
func TestRateLimiterMiddlewareBlocks(t *testing.T) {
	rl := middleware.NewRateLimiter(1, 2)

	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(rl.Middleware())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	// 前两次放行
	for i := 0; i < 2; i++ {
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/ping", nil))
		if rec.Code != http.StatusOK {
			t.Fatalf("第 %d 次请求应放行: %d", i+1, rec.Code)
		}
	}

	// 第三次被限流
	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/ping", nil))

	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("状态码不匹配: 期望 429, 实际 %d", rec.Code)
	}

	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("响应体不是合法 JSON: %v", err)
	}
	if body["code"] != float64(middleware.RateLimitCode) {
		t.Fatalf("业务码不匹配: 期望 %d, 实际 %v", middleware.RateLimitCode, body["code"])
	}
}

// TestRateLimiterMiddlewareDoesNotReachHandler 被限流时不应进入业务处理。
func TestRateLimiterMiddlewareDoesNotReachHandler(t *testing.T) {
	rl := middleware.NewRateLimiter(1, 1)

	reachCount := 0
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(rl.Middleware())
	engine.GET("/ping", func(c *gin.Context) {
		reachCount++
		c.String(http.StatusOK, "pong")
	})

	var lastCode int
	for i := 0; i < 2; i++ {
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/ping", nil))
		lastCode = rec.Code
	}

	if lastCode != http.StatusTooManyRequests {
		t.Fatalf("第二次请求应被限流: %d", lastCode)
	}
	if reachCount != 1 {
		t.Fatalf("业务处理应只执行 1 次, 实际 %d 次", reachCount)
	}
}

// TestRateLimiterInvalidConfig 非法参数应回退到默认值而非崩溃。
func TestRateLimiterInvalidConfig(t *testing.T) {
	rl := middleware.NewRateLimiter(0, 0)

	// 默认配置下前若干次应放行
	for i := 0; i < 10; i++ {
		if !rl.Allow("client") {
			t.Fatalf("默认配置不应过早限流，第 %d 次被拒", i+1)
		}
	}
}

// TestRateLimiterConcurrent 并发访问限流器不应 panic 或数据竞争。
func TestRateLimiterConcurrent(t *testing.T) {
	rl := middleware.NewRateLimiter(1000, 1000)

	const workers = 50
	var wg sync.WaitGroup
	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for j := 0; j < 20; j++ {
				rl.Allow("shared-client")
			}
		}()
	}
	wg.Wait()
}

// TestRateLimiterMiddlewareUsesUserKey 已鉴权时按用户限流，而非 IP。
func TestRateLimiterMiddlewareUsesUserKey(t *testing.T) {
	rl := middleware.NewRateLimiter(1, 2)

	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(func(c *gin.Context) {
		c.Set(middleware.ContextUserIDKey, int64(7))
		c.Next()
	}, rl.Middleware())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	for i := 0; i < 2; i++ {
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/ping", nil))
		if rec.Code != http.StatusOK {
			t.Fatalf("第 %d 次请求应放行: %d", i+1, rec.Code)
		}
	}

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/ping", nil))
	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("同一用户超额应被限流: %d", rec.Code)
	}
}

// TestRateLimiterRefills 令牌桶在时间流逝后应恢复额度。
func TestRateLimiterRefills(t *testing.T) {
	// 2 rps，突发 1
	rl := middleware.NewRateLimiter(2, 1)

	if !rl.Allow("client") {
		t.Fatal("首次请求应放行")
	}
	if rl.Allow("client") {
		t.Fatal("第二次请求应被限流")
	}

	// 等待令牌补充（2 rps → 约 0.5 秒补 1 个）
	for i := 0; i < 30; i++ {
		if rl.Allow("client") {
			return // 额度已恢复
		}
		time.Sleep(60 * time.Millisecond)
	}
	t.Fatal("令牌桶未在预期时间内恢复")
}
