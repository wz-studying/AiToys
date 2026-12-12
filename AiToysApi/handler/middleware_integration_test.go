package handler_test

import (
	"database/sql/driver"
	"net/http"
	"testing"
	"time"

	"aitoys/aitoysapi/handler"
	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/internal/testutil"
	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
)

// newAppWithMiddleware 创建挂载了生产中间件链路的测试应用。
func newAppWithMiddleware(t *testing.T) *testutil.TestEngine {
	t.Helper()
	te := testutil.NewTestEngine(t).WithMiddleware()
	svc := testutil.NewRoutedServices(te.Mock.GORM)
	testutil.RegisterRoutes(te.Engine, svc)
	return te
}

// TestMiddlewareCORSHeaders 通过中间件后应带跨域头。
func TestMiddlewareCORSHeaders(t *testing.T) {
	te := newAppWithMiddleware(t)

	resp := te.DoWithHeaders(http.MethodGet, "/health", nil, map[string]string{
		"Origin": "http://localhost:5173",
	})

	if resp.Header.Get("Access-Control-Allow-Origin") == "" {
		t.Fatalf("缺少跨域头: %v", resp.Header)
	}
}

// TestMiddlewarePreflight 预检请求应返回 204 且不进入业务逻辑。
func TestMiddlewarePreflight(t *testing.T) {
	te := newAppWithMiddleware(t)

	resp := te.DoWithHeaders(http.MethodOptions, "/api/v1/users/register", nil, map[string]string{
		"Origin":                        "http://localhost:5173",
		"Access-Control-Request-Method": "POST",
	})

	resp.AssertHTTPStatus(t, http.StatusNoContent)
}

// TestMiddlewareRequestIDHeader 响应应带 X-Request-Id。
func TestMiddlewareRequestIDHeader(t *testing.T) {
	te := newAppWithMiddleware(t)

	resp := te.Do(http.MethodGet, "/health", nil)

	if resp.Header.Get("X-Request-Id") == "" {
		t.Fatal("响应缺少 X-Request-Id 头")
	}
}

// TestMiddlewareRequestIDEcho 客户端传入的请求 ID 应被复用。
func TestMiddlewareRequestIDEcho(t *testing.T) {
	te := newAppWithMiddleware(t)

	resp := te.DoWithHeaders(http.MethodGet, "/health", nil, map[string]string{
		"X-Request-Id": "trace-xyz-789",
	})

	if got := resp.Header.Get("X-Request-Id"); got != "trace-xyz-789" {
		t.Fatalf("应复用客户端请求 ID: 期望 trace-xyz-789, 实际 %q", got)
	}
}

func TestMiddlewareOperatorIdentityPropagation(t *testing.T) {
	te := newAppWithMiddleware(t)

	te.Mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "child_info"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(0)}))
	te.Mock.ExpectQueryLoose(`INSERT INTO child_info`).
		WillReturnRows(testutil.Rows([]string{"id"}, []driver.Value{int64(1)}))

	resp := te.DoWithHeaders(http.MethodPost, "/api/v1/children", map[string]any{
		"userId":    1,
		"childName": "小明",
	}, map[string]string{
		"Authorization": "Bearer " + testutil.TestAccessToken(t, 1),
	})

	resp.AssertSuccess(t)
	te.Mock.AssertExpectations()
}

// TestMiddlewareOperatorIdentityViaBearer 鉴权接口下 JWT 身份写入上下文。
func TestMiddlewareOperatorIdentityViaBearer(t *testing.T) {
	tm := jwt.NewTokenManager("middleware-test-secret-0123456789", time.Hour)
	token, err := tm.Generate(5555)
	if err != nil {
		t.Fatalf("签发令牌失败: %v", err)
	}

	te := testutil.NewTestEngine(t).WithMiddleware()
	api := te.Engine.Group("/api/v1")
	api.Use(middleware.RequireAuth(tm))
	api.GET("/whoami", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"code": 0, "uid": handler.GetOperatorID(c)})
	})

	resp := te.DoWithHeaders(http.MethodGet, "/api/v1/whoami", nil, map[string]string{
		"Authorization": "Bearer " + token,
	})
	resp.AssertSuccess(t)
	resp.AssertContains(t, `"uid":5555`)
}

// TestMiddlewareRecoveryCatchesPanic handler panic 应被中间件捕获。
func TestMiddlewareRecoveryCatchesPanic(t *testing.T) {
	te := newAppWithMiddleware(t)

	// 注册一个会 panic 的路由
	te.Engine.GET("/api/v1/panic", func(c *gin.Context) {
		panic("内部错误")
	})

	resp := te.Do(http.MethodGet, "/api/v1/panic", nil)

	resp.AssertHTTPStatus(t, http.StatusInternalServerError)
	resp.AssertCode(t, 50000)
}

// TestMiddlewareInvalidIdentityDoesNotBlock 非法身份头不应拦截业务请求。
func TestMiddlewareInvalidIdentityDoesNotBlock(t *testing.T) {
	te := newAppWithMiddleware(t)

	resp := te.DoWithHeaders(http.MethodGet, "/health", nil, map[string]string{
		"Authorization": "Bearer not-a-number",
	})

	resp.AssertHTTPStatus(t, http.StatusOK)
	resp.AssertContains(t, `"status":"ok"`)
}

// TestMiddlewareFullChainStatusCode 中间件链路下业务码仍正确。
func TestMiddlewareFullChainStatusCode(t *testing.T) {
	te := newAppWithMiddleware(t)

	// 未注册的路由
	resp := te.Do(http.MethodGet, "/api/v1/definitely-not-exist", nil)
	resp.AssertHTTPStatus(t, http.StatusNotFound)

	// 参数错误
	resp = te.Do(http.MethodPost, "/api/v1/users/register", map[string]any{})
	resp.AssertCode(t, 40001)

	// 成功
	resp = te.Do(http.MethodGet, "/health", nil)
	resp.AssertHTTPStatus(t, http.StatusOK)
	resp.AssertContains(t, `"status":"ok"`)
}
