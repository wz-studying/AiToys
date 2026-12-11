package middleware_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"testing"

	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
)

// newEngine 创建一个挂载了指定中间件的测试引擎。
func newEngine(t testing.TB, mw ...gin.HandlerFunc) *gin.Engine {
	t.Helper()
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(mw...)
	return engine
}

// doRequest 发起一次请求。
func doRequest(t testing.TB, engine *gin.Engine, method, target string, headers map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, target, nil)
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)
	return rec
}

// TestCORSAllowsOrigin 跨域请求应带 Access-Control-Allow-Origin 头。
func TestCORSAllowsOrigin(t *testing.T) {
	engine := newEngine(t, middleware.CORS())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	rec := doRequest(t, engine, http.MethodGet, "/ping", map[string]string{
		"Origin": "http://client.local",
	})

	if got := rec.Header().Get("Access-Control-Allow-Origin"); got == "" {
		t.Fatal("缺少 Allow-Origin 头")
	}
}

// TestCORSAllowHeaders 预检响应的允许请求头应包含 Authorization。
func TestCORSAllowHeaders(t *testing.T) {
	engine := newEngine(t, middleware.CORS())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	rec := doRequest(t, engine, http.MethodOptions, "/ping", map[string]string{
		"Origin":                         "http://client.local",
		"Access-Control-Request-Method":  "GET",
		"Access-Control-Request-Headers": "Authorization",
	})

	methods := rec.Header().Get("Access-Control-Allow-Methods")
	if !strings.Contains(methods, "GET") {
		t.Fatalf("Allow-Methods 不含 GET: %q", methods)
	}

	got := rec.Header().Get("Access-Control-Allow-Headers")
	if !strings.Contains(strings.ToLower(got), "authorization") {
		t.Fatalf("Allow-Headers 不含 Authorization: %q", got)
	}
}

// TestCORSPreflight 预检请求应返回 204 且不进入业务处理。
func TestCORSPreflight(t *testing.T) {
	called := false
	engine := newEngine(t, middleware.CORS())
	engine.GET("/ping", func(c *gin.Context) {
		called = true
		c.String(http.StatusOK, "pong")
	})

	rec := doRequest(t, engine, http.MethodOptions, "/ping", map[string]string{
		"Origin":                        "http://client.local",
		"Access-Control-Request-Method": "GET",
	})

	if rec.Code != http.StatusNoContent {
		t.Fatalf("预检状态码不匹配: 期望 204, 实际 %d", rec.Code)
	}
	if called {
		t.Fatal("预检请求不应进入业务处理函数")
	}
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got == "" {
		t.Fatalf("预检响应缺少 Allow-Origin: %q", got)
	}
}

// TestCORSDoesNotBlockNormalRequest 普通请求应正常放行。
func TestCORSDoesNotBlockNormalRequest(t *testing.T) {
	engine := newEngine(t, middleware.CORS())
	engine.POST("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	rec := doRequest(t, engine, http.MethodPost, "/ping", nil)

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: 期望 200, 实际 %d", rec.Code)
	}
	if rec.Body.String() != "pong" {
		t.Fatalf("响应体不匹配: %s", rec.Body.String())
	}
}

// TestCORSPreflightOnPost 预检请求对 POST 同样返回 204。
func TestCORSPreflightOnPost(t *testing.T) {
	engine := newEngine(t, middleware.CORS())
	engine.POST("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	rec := doRequest(t, engine, http.MethodOptions, "/ping", map[string]string{
		"Origin":                        "http://client.local",
		"Access-Control-Request-Method": "POST",
	})

	if rec.Code != http.StatusNoContent {
		t.Fatalf("预检状态码不匹配: 期望 204, 实际 %d", rec.Code)
	}
}

// TestOperatorIdentityFromBearer Bearer Token 应写入上下文。
func TestOperatorIdentityFromBearer(t *testing.T) {
	var got int64
	engine := newEngine(t, middleware.OperatorIdentity())
	engine.GET("/who", func(c *gin.Context) {
		if v, ok := c.Get(middleware.ContextUserIDKey); ok {
			got, _ = v.(int64)
		}
		c.String(http.StatusOK, "ok")
	})

	rec := doRequest(t, engine, http.MethodGet, "/who", map[string]string{
		"Authorization": "Bearer 1001",
	})

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: %d", rec.Code)
	}
	if got != 1001 {
		t.Fatalf("操作人 ID 不匹配: 期望 1001, 实际 %d", got)
	}
}

// TestOperatorIdentityFromHeader X-User-Id 头应写入上下文。
func TestOperatorIdentityFromHeader(t *testing.T) {
	var got int64
	engine := newEngine(t, middleware.OperatorIdentity())
	engine.GET("/who", func(c *gin.Context) {
		if v, ok := c.Get(middleware.ContextUserIDKey); ok {
			got, _ = v.(int64)
		}
		c.String(http.StatusOK, "ok")
	})

	doRequest(t, engine, http.MethodGet, "/who", map[string]string{
		"X-User-Id": "2002",
	})

	if got != 2002 {
		t.Fatalf("操作人 ID 不匹配: 期望 2002, 实际 %d", got)
	}
}

// TestOperatorIdentityBearerPriority Bearer 优先级高于 X-User-Id。
func TestOperatorIdentityBearerPriority(t *testing.T) {
	var got int64
	engine := newEngine(t, middleware.OperatorIdentity())
	engine.GET("/who", func(c *gin.Context) {
		if v, ok := c.Get(middleware.ContextUserIDKey); ok {
			got, _ = v.(int64)
		}
		c.String(http.StatusOK, "ok")
	})

	doRequest(t, engine, http.MethodGet, "/who", map[string]string{
		"Authorization": "Bearer 1001",
		"X-User-Id":     "2002",
	})

	if got != 1001 {
		t.Fatalf("Bearer 应优先: 期望 1001, 实际 %d", got)
	}
}

// TestOperatorIdentityInvalidValues 非法值不应写入上下文，且不拦截请求。
func TestOperatorIdentityInvalidValues(t *testing.T) {
	cases := []struct {
		name    string
		headers map[string]string
	}{
		{"无任何身份头", nil},
		{"Bearer 空值", map[string]string{"Authorization": "Bearer "}},
		{"Bearer 非数字", map[string]string{"Authorization": "Bearer abc"}},
		{"Bearer 负数", map[string]string{"Authorization": "Bearer -1"}},
		{"Bearer 零", map[string]string{"Authorization": "Bearer 0"}},
		{"X-User-Id 非数字", map[string]string{"X-User-Id": "xyz"}},
		{"X-User-Id 负数", map[string]string{"X-User-Id": "-5"}},
		{"X-User-Id 空串", map[string]string{"X-User-Id": ""}},
		{"Authorization 非 Bearer 前缀", map[string]string{"Authorization": "Basic abc123"}},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			found := false
			engine := newEngine(t, middleware.OperatorIdentity())
			engine.GET("/who", func(c *gin.Context) {
				if _, ok := c.Get(middleware.ContextUserIDKey); ok {
					found = true
				}
				c.String(http.StatusOK, "ok")
			})

			rec := doRequest(t, engine, http.MethodGet, "/who", c.headers)

			if rec.Code != http.StatusOK {
				t.Fatalf("非法身份不应拦截请求: 状态码 %d", rec.Code)
			}
			if found {
				t.Fatal("非法身份不应写入上下文")
			}
		})
	}
}

// TestOperatorIdentityBearerWhitespace Bearer 值带空格应被裁剪。
func TestOperatorIdentityBearerWhitespace(t *testing.T) {
	var got int64
	engine := newEngine(t, middleware.OperatorIdentity())
	engine.GET("/who", func(c *gin.Context) {
		if v, ok := c.Get(middleware.ContextUserIDKey); ok {
			got, _ = v.(int64)
		}
		c.String(http.StatusOK, "ok")
	})

	doRequest(t, engine, http.MethodGet, "/who", map[string]string{
		"Authorization": "Bearer   3003  ",
	})

	if got != 3003 {
		t.Fatalf("操作人 ID 不匹配: 期望 3003, 实际 %d", got)
	}
}

// TestOperatorIdentityLargeID 超出 int32 范围的 ID 应正确解析。
func TestOperatorIdentityLargeID(t *testing.T) {
	var got int64
	engine := newEngine(t, middleware.OperatorIdentity())
	engine.GET("/who", func(c *gin.Context) {
		if v, ok := c.Get(middleware.ContextUserIDKey); ok {
			got, _ = v.(int64)
		}
		c.String(http.StatusOK, "ok")
	})

	const bigID = int64(9007199254740993)
	doRequest(t, engine, http.MethodGet, "/who", map[string]string{
		"X-User-Id": strconv.FormatInt(bigID, 10),
	})

	if got != bigID {
		t.Fatalf("大整数 ID 不匹配: 期望 %d, 实际 %d", bigID, got)
	}
}

// TestRequestIDGenerates 自动生成请求 ID 并写入响应头。
func TestRequestIDGenerates(t *testing.T) {
	var got string
	engine := newEngine(t, middleware.RequestID())
	engine.GET("/ping", func(c *gin.Context) {
		if v, ok := c.Get(middleware.RequestIDKey); ok {
			got, _ = v.(string)
		}
		c.String(http.StatusOK, "pong")
	})
	rec := doRequest(t, engine, http.MethodGet, "/ping", nil)

	header := rec.Header().Get("X-Request-Id")
	if header == "" {
		t.Fatal("响应头缺少 X-Request-Id")
	}
	if got != header {
		t.Fatalf("上下文与响应头不一致: 上下文 %q, 响应头 %q", got, header)
	}
}

// TestRequestIDReusesClientValue 客户端传入的 X-Request-Id 应被复用。
func TestRequestIDReusesClientValue(t *testing.T) {
	engine := newEngine(t, middleware.RequestID())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	rec := doRequest(t, engine, http.MethodGet, "/ping", map[string]string{
		"X-Request-Id": "trace-abc-123",
	})

	if got := rec.Header().Get("X-Request-Id"); got != "trace-abc-123" {
		t.Fatalf("应复用客户端请求 ID: 期望 trace-abc-123, 实际 %q", got)
	}
}

// TestRequestIDUnique 每次请求生成的 ID 应唯一。
func TestRequestIDUnique(t *testing.T) {
	engine := newEngine(t, middleware.RequestID())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	seen := make(map[string]bool)
	for i := 0; i < 100; i++ {
		rec := doRequest(t, engine, http.MethodGet, "/ping", nil)
		id := rec.Header().Get("X-Request-Id")
		if seen[id] {
			t.Fatalf("请求 ID 重复: %s", id)
		}
		seen[id] = true
	}
}

// TestRequestIDConcurrent 并发请求下 ID 应唯一且不panic。
func TestRequestIDConcurrent(t *testing.T) {
	engine := newEngine(t, middleware.RequestID())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	const workers = 50

	var mu sync.Mutex
	seen := make(map[string]bool)

	var wg sync.WaitGroup
	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			rec := doRequest(t, engine, http.MethodGet, "/ping", nil)
			id := rec.Header().Get("X-Request-Id")
			mu.Lock()
			defer mu.Unlock()
			if seen[id] {
				t.Errorf("请求 ID 重复: %s", id)
			}
			seen[id] = true
		}()
	}
	wg.Wait()
}

// TestRecoveryCatchesPanic panic 应被捕获并返回 500。
func TestRecoveryCatchesPanic(t *testing.T) {
	engine := newEngine(t, middleware.Recovery())
	engine.GET("/boom", func(c *gin.Context) { panic("炸了") })

	rec := doRequest(t, engine, http.MethodGet, "/boom", nil)

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("状态码不匹配: 期望 500, 实际 %d", rec.Code)
	}

	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("响应体不是合法 JSON: %v", err)
	}
	if body["code"] != float64(50000) {
		t.Fatalf("业务码不匹配: 期望 50000, 实际 %v", body["code"])
	}
}

// TestRecoveryDoesNotLeakPanicMessage 响应体不应包含 panic 原始信息。
func TestRecoveryDoesNotLeakPanicMessage(t *testing.T) {
	engine := newEngine(t, middleware.Recovery())
	engine.GET("/boom", func(c *gin.Context) { panic("数据库密码是 hunter2") })

	rec := doRequest(t, engine, http.MethodGet, "/boom", nil)

	if strings.Contains(rec.Body.String(), "hunter2") {
		t.Fatalf("响应体泄漏了 panic 内容: %s", rec.Body.String())
	}
}

// TestRecoveryPassesNormalRequest 正常请求不受影响。
func TestRecoveryPassesNormalRequest(t *testing.T) {
	engine := newEngine(t, middleware.Recovery())
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	rec := doRequest(t, engine, http.MethodGet, "/ping", nil)

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: 期望 200, 实际 %d", rec.Code)
	}
	if rec.Body.String() != "pong" {
		t.Fatalf("响应体不匹配: %s", rec.Body.String())
	}
}

// TestRecoveryAbortsRemainingHandlers panic 后不应继续执行后续 handler。
func TestRecoveryAbortsRemainingHandlers(t *testing.T) {
	reached := false
	engine := newEngine(t, middleware.Recovery())
	engine.GET("/boom", func(c *gin.Context) { panic("炸了") })
	engine.Use(func(c *gin.Context) {
		reached = true
		c.Next()
	})

	rec := doRequest(t, engine, http.MethodGet, "/boom", nil)

	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("状态码不匹配: 期望 500, 实际 %d", rec.Code)
	}
	if reached {
		t.Fatal("panic 后不应继续执行后续中间件")
	}
}

// TestMiddlewareChainOrder 多个中间件按注册顺序执行。
func TestMiddlewareChainOrder(t *testing.T) {
	var order []string

	engine := gin.New()
	engine.Use(func(c *gin.Context) {
		order = append(order, "first-in")
		c.Next()
		order = append(order, "first-out")
	})
	engine.Use(func(c *gin.Context) {
		order = append(order, "second-in")
		c.Next()
		order = append(order, "second-out")
	})
	engine.GET("/ping", func(c *gin.Context) {
		order = append(order, "handler")
		c.String(http.StatusOK, "pong")
	})

	doRequest(t, engine, http.MethodGet, "/ping", nil)

	expected := []string{"first-in", "second-in", "handler", "second-out", "first-out"}
	if len(order) != len(expected) {
		t.Fatalf("执行顺序长度不匹配: 期望 %v, 实际 %v", expected, order)
	}
	for i := range expected {
		if order[i] != expected[i] {
			t.Fatalf("执行顺序不匹配: 期望 %v, 实际 %v", expected, order)
		}
	}
}

// TestFullStackMiddleware 组合所有中间件的完整链路。
func TestFullStackMiddleware(t *testing.T) {
	var operatorID int64
	engine := newEngine(t,
		middleware.RequestID(),
		middleware.Recovery(),
		middleware.CORS(),
		middleware.OperatorIdentity(),
	)
	engine.GET("/ping", func(c *gin.Context) {
		if v, ok := c.Get(middleware.ContextUserIDKey); ok {
			operatorID, _ = v.(int64)
		}
		c.JSON(http.StatusOK, gin.H{"code": 0, "message": "success"})
	})

	rec := doRequest(t, engine, http.MethodGet, "/ping", map[string]string{
		"Authorization": "Bearer 8888",
		"Origin":        "http://client.local",
	})

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: %d", rec.Code)
	}
	if operatorID != 8888 {
		t.Fatalf("操作人 ID 不匹配: 期望 8888, 实际 %d", operatorID)
	}
	if rec.Header().Get("X-Request-Id") == "" {
		t.Fatal("缺少 X-Request-Id 响应头")
	}
	if rec.Header().Get("Access-Control-Allow-Origin") == "" {
		t.Fatal("缺少 CORS 响应头")
	}
}

// TestFullStackPreflight 组合中间件下预检请求应返回 204。
func TestFullStackPreflight(t *testing.T) {
	engine := newEngine(t,
		middleware.RequestID(),
		middleware.Recovery(),
		middleware.CORS(),
		middleware.OperatorIdentity(),
	)
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })

	rec := doRequest(t, engine, http.MethodOptions, "/ping", map[string]string{
		"Origin":                        "http://client.local",
		"Access-Control-Request-Method": "GET",
	})

	if rec.Code != http.StatusNoContent {
		t.Fatalf("预检状态码不匹配: 期望 204, 实际 %d", rec.Code)
	}
}
