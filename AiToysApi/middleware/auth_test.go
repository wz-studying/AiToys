package middleware_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
)

const authTestSecret = "auth-test-secret"

// newAuthEngine 构建挂载了鉴权中间件的测试引擎。
func newAuthEngine(t testing.TB, tm *jwt.TokenManager) (*gin.Engine, *jwt.TokenManager) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(middleware.RequireAuth(tm))
	engine.GET("/protected", func(c *gin.Context) {
		uid, _ := c.Get(middleware.ContextUserIDKey)
		c.JSON(http.StatusOK, gin.H{"code": 0, "uid": uid})
	})
	return engine, tm
}

// issueToken 签发一个测试令牌。
func issueToken(t testing.TB, tm *jwt.TokenManager, userID int64) string {
	t.Helper()
	token, err := tm.Generate(userID)
	if err != nil {
		t.Fatalf("签发令牌失败: %v", err)
	}
	return token
}

// TestRequireAuthValidToken 有效令牌应放行并写入操作人 ID。
func TestRequireAuthValidToken(t *testing.T) {
	tm := jwt.NewTokenManager(authTestSecret, time.Hour)
	engine, _ := newAuthEngine(t, tm)

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.Header.Set("Authorization", "Bearer "+issueToken(t, tm, 42))

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: 期望 200, 实际 %d", rec.Code)
	}

	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("响应体解析失败: %v", err)
	}
	if body["uid"] != float64(42) {
		t.Fatalf("操作人 ID 不匹配: 期望 42, 实际 %v", body["uid"])
	}
}

// TestRequireAuthMissingToken 缺少令牌应返回 401。
func TestRequireAuthMissingToken(t *testing.T) {
	tm := jwt.NewTokenManager(authTestSecret, time.Hour)
	engine, _ := newAuthEngine(t, tm)

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/protected", nil))

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("状态码不匹配: 期望 401, 实际 %d", rec.Code)
	}
	assertUnauthorizedBody(t, rec)
}

// TestRequireAuthInvalidToken 各类非法令牌都应返回 401。
func TestRequireAuthInvalidToken(t *testing.T) {
	tm := jwt.NewTokenManager(authTestSecret, time.Hour)
	engine, _ := newAuthEngine(t, tm)

	cases := []struct {
		name   string
		header string
	}{
		{"空 Authorization", ""},
		{"无 Bearer 前缀", "abcdef"},
		{"Basic 前缀", "Basic YWJjOmRlZg=="},
		{"Bearer 空值", "Bearer "},
		{"Bearer 垃圾串", "Bearer not-a-jwt"},
		{"Bearer 三段但非法", "Bearer a.b.c"},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			req := httptest.NewRequest(http.MethodGet, "/protected", nil)
			if c.header != "" {
				req.Header.Set("Authorization", c.header)
			}

			rec := httptest.NewRecorder()
			engine.ServeHTTP(rec, req)

			if rec.Code != http.StatusUnauthorized {
				t.Fatalf("状态码不匹配: 期望 401, 实际 %d", rec.Code)
			}
			assertUnauthorizedBody(t, rec)
		})
	}
}

// TestRequireAuthExpiredToken 过期令牌应返回 401。
func TestRequireAuthExpiredToken(t *testing.T) {
	tm := jwt.NewTokenManager(authTestSecret, time.Nanosecond)
	engine, _ := newAuthEngine(t, tm)

	token := issueToken(t, tm, 1)
	time.Sleep(2 * time.Millisecond)

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("状态码不匹配: 期望 401, 实际 %d", rec.Code)
	}
}

// TestRequireAuthWrongSecret 其他密钥签发的令牌应返回 401。
func TestRequireAuthWrongSecret(t *testing.T) {
	signer := jwt.NewTokenManager(authTestSecret, time.Hour)
	tm := jwt.NewTokenManager("different-secret", time.Hour)
	engine, _ := newAuthEngine(t, tm)

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.Header.Set("Authorization", "Bearer "+issueToken(t, signer, 1))

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("状态码不匹配: 期望 401, 实际 %d", rec.Code)
	}
}

// TestRequireAuthNilTokenManager 令牌管理器为 nil 时应拒绝一切请求。
func TestRequireAuthNilTokenManager(t *testing.T) {
	engine, _ := newAuthEngine(t, nil)

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.Header.Set("Authorization", "Bearer whatever")

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("状态码不匹配: 期望 401, 实际 %d", rec.Code)
	}
}

// TestRequireAuthOverridesIdentity 有效令牌应覆盖请求头里的裸 ID。
//
// 防止客户端通过伪造 X-User-Id 冒充他人身份。
func TestRequireAuthOverridesIdentity(t *testing.T) {
	tm := jwt.NewTokenManager(authTestSecret, time.Hour)
	engine, _ := newAuthEngine(t, tm)

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.Header.Set("Authorization", "Bearer "+issueToken(t, tm, 100))
	req.Header.Set("X-User-Id", "999") // 伪造身份

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: 期望 200, 实际 %d", rec.Code)
	}

	var body map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &body)
	if body["uid"] != float64(100) {
		t.Fatalf("应以令牌身份为准: 期望 100, 实际 %v", body["uid"])
	}
}

// TestRequireAuthBlocksHandler 未通过鉴权时不应进入业务处理。
func TestRequireAuthBlocksHandler(t *testing.T) {
	tm := jwt.NewTokenManager(authTestSecret, time.Hour)

	reached := false
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(middleware.RequireAuth(tm))
	engine.GET("/protected", func(c *gin.Context) {
		reached = true
		c.String(http.StatusOK, "ok")
	})

	rec := httptest.NewRecorder()
	engine.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/protected", nil))

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("状态码不匹配: 期望 401, 实际 %d", rec.Code)
	}
	if reached {
		t.Fatal("鉴权失败时不应进入业务处理")
	}
}

// TestRequireAuthConcurrent 并发鉴权请求应全部正确。
func TestRequireAuthConcurrent(t *testing.T) {
	tm := jwt.NewTokenManager(authTestSecret, time.Hour)
	engine, _ := newAuthEngine(t, tm)

	token := issueToken(t, tm, 555)

	const workers = 50
	done := make(chan int, workers)

	for i := 0; i < workers; i++ {
		go func() {
			req := httptest.NewRequest(http.MethodGet, "/protected", nil)
			req.Header.Set("Authorization", "Bearer "+token)
			rec := httptest.NewRecorder()
			engine.ServeHTTP(rec, req)
			done <- rec.Code
		}()
	}

	for i := 0; i < workers; i++ {
		if code := <-done; code != http.StatusOK {
			t.Fatalf("并发请求状态码异常: %d", code)
		}
	}
}

// assertUnauthorizedBody 断言响应体为标准 401 结构。
func assertUnauthorizedBody(t testing.TB, rec *httptest.ResponseRecorder) {
	t.Helper()

	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("响应体不是合法 JSON: %v", err)
	}
	if body["code"] != float64(middleware.CodeUnauthorized) {
		t.Fatalf("业务码不匹配: 期望 %d, 实际 %v", middleware.CodeUnauthorized, body["code"])
	}
	if msg, ok := body["message"].(string); !ok || msg == "" {
		t.Fatalf("响应体缺少错误消息: %s", rec.Body.String())
	}
}
