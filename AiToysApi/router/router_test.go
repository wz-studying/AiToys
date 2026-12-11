package router_test

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/internal/testutil"
	"aitoys/aitoysapi/middleware"
	"aitoys/aitoysapi/router"

	"github.com/gin-gonic/gin"
)

// newApp 构建一个挂载了完整中间件 + 路由的测试应用。
//
// withAuth 为 true 时启用强制鉴权。
func newApp(t *testing.T, withAuth bool) (*gin.Engine, *jwt.TokenManager) {
	t.Helper()

	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(middleware.RequestID())
	engine.Use(middleware.Recovery())
	engine.Use(middleware.CORS())

	var tm *jwt.TokenManager
	if withAuth {
		tm = jwt.NewTokenManager("router-test-secret", time.Hour)
	}

	te := testutil.NewTestEngine(t)
	svc := testutil.NewRoutedServices(te.Mock.GORM)

	deps := &router.Dependencies{
		User:        svc.User,
		Child:       svc.Child,
		Device:      svc.Device,
		Session:     svc.Session,
		Message:     svc.Message,
		Task:        svc.Task,
		Record:      svc.Record,
		Points:      svc.Points,
		Alert:       svc.Alert,
		Emotion:     svc.Emotion,
		Achievement: svc.Achievement,
		Feedback:    svc.Feedback,
		Tokens:      tm,
	}
	deps.RegisterAll(engine.Group("/api/v1"))
	router.RegisterHealth(engine)

	return engine, tm
}

// do 发起一次请求。
func do(t *testing.T, engine *gin.Engine, method, target string, headers map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, target, nil)
	for k, v := range headers {
		req.Header.Set(k, v)
	}
	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)
	return rec
}

// authHeaders 生成携带有效令牌的请求头。
func authHeaders(t *testing.T, tm *jwt.TokenManager) map[string]string {
	t.Helper()
	token, err := tm.Generate(1)
	if err != nil {
		t.Fatalf("签发令牌失败: %v", err)
	}
	return map[string]string{"Authorization": "Bearer " + token}
}

// TestPublicRoutesNoAuth 公开路由在未鉴权时也应可访问（不会返回 401）。
func TestPublicRoutesNoAuth(t *testing.T) {
	engine, _ := newApp(t, true)

	publicRoutes := []struct {
		method string
		target string
	}{
		{http.MethodPost, "/api/v1/users/register"},
		{http.MethodPost, "/api/v1/users/login"},
		{http.MethodPost, "/api/v1/users/refresh"},
		{http.MethodGet, "/api/v1/points/products"},
		{http.MethodGet, "/api/v1/encouragement-phrases/random"},
		{http.MethodGet, "/api/v1/sunrise-sunset"},
		{http.MethodGet, "/api/v1/sync/poll"},
	}

	for _, r := range publicRoutes {
		t.Run(r.method+" "+r.target, func(t *testing.T) {
			rec := do(t, engine, r.method, r.target, nil)
			if rec.Code == http.StatusUnauthorized {
				t.Fatalf("公开路由不应要求鉴权: %s %s", r.method, r.target)
			}
		})
	}
}

// TestProtectedRoutesRequireAuth 敏感路由缺少令牌时应返回 401。
func TestProtectedRoutesRequireAuth(t *testing.T) {
	engine, _ := newApp(t, true)

	protectedRoutes := []struct {
		method string
		target string
	}{
		{http.MethodGet, "/api/v1/users/1"},
		{http.MethodPut, "/api/v1/users/1"},
		{http.MethodPut, "/api/v1/users/1/password"},
		{http.MethodDelete, "/api/v1/users/1"},
		{http.MethodGet, "/api/v1/users"},
		{http.MethodPost, "/api/v1/users/logout"},
		{http.MethodPost, "/api/v1/children"},
		{http.MethodGet, "/api/v1/children/1"},
		{http.MethodPost, "/api/v1/devices/register"},
		{http.MethodPost, "/api/v1/sessions"},
		{http.MethodPost, "/api/v1/messages"},
		{http.MethodPost, "/api/v1/tasks"},
		{http.MethodPost, "/api/v1/records/check-in"},
		{http.MethodPost, "/api/v1/points/add"},
		{http.MethodPost, "/api/v1/points/use"},
		{http.MethodGet, "/api/v1/children/1/points"},
		{http.MethodPost, "/api/v1/alerts"},
		{http.MethodPost, "/api/v1/emotions"},
		{http.MethodGet, "/api/v1/achievements"},
		{http.MethodPost, "/api/v1/feedback"},
	}

	for _, r := range protectedRoutes {
		t.Run(r.method+" "+r.target, func(t *testing.T) {
			rec := do(t, engine, r.method, r.target, nil)
			if rec.Code != http.StatusUnauthorized {
				t.Fatalf("敏感路由应要求鉴权: %s %s → %d", r.method, r.target, rec.Code)
			}
		})
	}
}

// TestProtectedRoutesWithToken 携带有效令牌时不再返回 401。
func TestProtectedRoutesWithToken(t *testing.T) {
	engine, tm := newApp(t, true)
	headers := authHeaders(t, tm)

	protectedRoutes := []struct {
		method string
		target string
	}{
		{http.MethodGet, "/api/v1/users/1"},
		{http.MethodGet, "/api/v1/children/1"},
		{http.MethodGet, "/api/v1/children/1/points"},
		{http.MethodGet, "/api/v1/achievements"},
	}

	for _, r := range protectedRoutes {
		t.Run(r.method+" "+r.target, func(t *testing.T) {
			rec := do(t, engine, r.method, r.target, headers)
			if rec.Code == http.StatusUnauthorized {
				t.Fatalf("有效令牌不应被拒: %s %s", r.method, r.target)
			}
		})
	}
}

// TestAuthDisabledNoRejection 未启用鉴权时路由表照常工作。
func TestAuthDisabledNoRejection(t *testing.T) {
	engine, _ := newApp(t, false)

	routes := []struct {
		method string
		target string
	}{
		{http.MethodGet, "/api/v1/users/1"},
		{http.MethodGet, "/api/v1/children/1/points"},
		{http.MethodGet, "/api/v1/points/products"},
	}

	for _, r := range routes {
		t.Run(r.method+" "+r.target, func(t *testing.T) {
			rec := do(t, engine, r.method, r.target, nil)
			if rec.Code == http.StatusUnauthorized {
				t.Fatalf("未启用鉴权时不应返回 401: %s %s", r.method, r.target)
			}
		})
	}
}

// TestHealthEndpoint 健康检查不在鉴权范围内。
func TestHealthEndpoint(t *testing.T) {
	engine, _ := newApp(t, true)

	rec := do(t, engine, http.MethodGet, "/health", nil)

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: 期望 200, 实际 %d", rec.Code)
	}
	if rec.Body.String() != `{"status":"ok"}` {
		t.Fatalf("响应体不匹配: %s", rec.Body.String())
	}
}

// TestRoutePathsUnique 路由表中不应出现重复的「方法 + 路径」组合。
//
// Gin 在注册重复路由时会 panic，这里显式验证以防重构时引入重复。
func TestRoutePathsUnique(t *testing.T) {
	engine, _ := newApp(t, false)

	seen := make(map[string]bool)
	for _, route := range engine.Routes() {
		key := route.Method + " " + route.Path
		if seen[key] {
			t.Fatalf("路由重复: %s", key)
		}
		seen[key] = true
	}
}

// TestExpectedRoutesPresent 关键路由必须存在（防止重构时误删）。
func TestExpectedRoutesPresent(t *testing.T) {
	engine, _ := newApp(t, false)

	seen := make(map[string]bool)
	for _, route := range engine.Routes() {
		seen[route.Method+" "+route.Path] = true
	}

	expected := []string{
		"POST /api/v1/users/register",
		"POST /api/v1/users/login",
		"POST /api/v1/users/refresh",
		"POST /api/v1/users/logout",
		"GET /api/v1/users/:id",
		"GET /api/v1/users",
		"POST /api/v1/children",
		"GET /api/v1/children/:id/points",
		"GET /api/v1/children/:id/points/trend",
		"GET /api/v1/children/:id/points/transactions",
		"POST /api/v1/children/:id/points/redeem",
		"GET /api/v1/points/products",
		"POST /api/v1/points/add",
		"POST /api/v1/points/use",
		"POST /api/v1/tasks",
		"POST /api/v1/records/check-in",
		"POST /api/v1/alerts",
		"POST /api/v1/emotions",
		"GET /api/v1/achievements",
		"GET /api/v1/sync",
		"GET /api/v1/sync/poll",
		"GET /api/v1/sunrise-sunset",
		"GET /api/v1/encouragement-phrases/random",
		"GET /health",
	}

	for _, e := range expected {
		if !seen[e] {
			t.Errorf("缺少路由: %s", e)
		}
	}
}

// TestLegacyRoutePathsRemoved 旧版路径形态不应再存在（避免两套 API 并存）。
//
// 历史上 router/router.go 与 handler/router.go 使用过这些路径。
func TestLegacyRoutePathsRemoved(t *testing.T) {
	engine, _ := newApp(t, false)

	seen := make(map[string]bool)
	for _, route := range engine.Routes() {
		seen[route.Method+" "+route.Path] = true
	}

	legacy := []string{
		"GET /api/v1/points/child/:childId",
		"GET /api/v1/points/child/:childId/transactions",
		"GET /api/v1/emotions/today/:id",
		"GET /api/v1/emotions/latest/:id",
		"GET /api/v1/emotions/history/:id",
		"GET /api/v1/emotions/alerts/:childId",
	}

	for _, l := range legacy {
		if seen[l] {
			t.Errorf("旧版路由仍存在: %s", l)
		}
	}
}
