package handler_test

import (
	"net/http"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/internal/testutil"
	"aitoys/aitoysapi/router"

	"github.com/gin-gonic/gin"
)

// newAuthApp 构建一个启用了强制鉴权的测试应用。
func newAuthApp(t *testing.T) (*testutil.TestEngine, *jwt.TokenManager) {
	t.Helper()

	gin.SetMode(gin.TestMode)
	te := testutil.NewTestEngine(t).WithMiddleware()

	tm := jwt.NewTokenManagerWithRefresh("handler-test-secret", time.Hour, 24*time.Hour)
	tm.SetRevoker(jwt.NewRevoker())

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
	deps.RegisterAll(te.Engine.Group("/api/v1"))
	router.RegisterHealth(te.Engine)

	return te, tm
}

// bearer 生成带 Bearer 令牌的请求头。
func bearer(t *testing.T, tm *jwt.TokenManager, userID int64) map[string]string {
	t.Helper()
	token, err := tm.GenerateAccess(userID)
	if err != nil {
		t.Fatalf("签发令牌失败: %v", err)
	}
	return map[string]string{"Authorization": "Bearer " + token}
}

// TestRefreshTokenMissingParam 缺少刷新令牌参数应返回参数错误。
func TestRefreshTokenMissingParam(t *testing.T) {
	te, _ := newAuthApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{})
	resp.AssertCode(t, 40001)
}

// TestRefreshTokenWithAccessToken 用访问令牌换刷新令牌应被拒绝。
func TestRefreshTokenWithAccessToken(t *testing.T) {
	te, tm := newAuthApp(t)

	access, err := tm.GenerateAccess(1)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	resp := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{
		"refreshToken": access,
	})
	resp.AssertCode(t, 40003)
}

// TestRefreshTokenInvalid 无效刷新令牌应被拒绝。
func TestRefreshTokenInvalid(t *testing.T) {
	te, _ := newAuthApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{
		"refreshToken": "not-a-jwt",
	})
	resp.AssertCode(t, 40003)
}

// TestRefreshTokenSuccess 有效刷新令牌应换得新的访问令牌。
func TestRefreshTokenSuccess(t *testing.T) {
	te, tm := newAuthApp(t)

	_, refresh, err := tm.GeneratePair(42)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	resp := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{
		"refreshToken": refresh,
	})
	resp.AssertSuccess(t)

	// 响应中应含新的访问令牌
	data := resp.Data()
	newToken, _ := data["token"].(string)
	newRefresh, _ := data["refreshToken"].(string)

	if newToken == "" {
		t.Fatalf("响应缺少访问令牌: %s", resp.Body)
	}
	if newRefresh == "" {
		t.Fatalf("响应缺少刷新令牌: %s", resp.Body)
	}
	if expiresIn, _ := data["expiresIn"].(float64); expiresIn <= 0 {
		t.Fatalf("expiresIn 不合法: %v", data["expiresIn"])
	}

	// 新访问令牌应可用，且携带原用户身份
	claims, err := tm.ParseAccess(newToken)
	if err != nil {
		t.Fatalf("新访问令牌无效: %v", err)
	}
	if claims.UserID() != 42 {
		t.Fatalf("用户 ID 不匹配: %d", claims.UserID())
	}
}

// TestRefreshTokenRevokesOldOne 刷新后旧刷新令牌应立即失效（防重放）。
func TestRefreshTokenRevokesOldOne(t *testing.T) {
	te, tm := newAuthApp(t)

	_, oldRefresh, err := tm.GeneratePair(42)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	// 第一次刷新成功
	resp := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{
		"refreshToken": oldRefresh,
	})
	resp.AssertSuccess(t)

	// 旧刷新令牌应已被吊销
	if _, err := tm.ParseRefresh(oldRefresh); err == nil {
		t.Fatal("旧刷新令牌应已被吊销")
	}

	// 再次使用旧令牌应失败
	resp2 := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{
		"refreshToken": oldRefresh,
	})
	resp2.AssertCode(t, 40003)
}

// TestRefreshTokenRotation 新刷新令牌可继续使用（链式刷新）。
func TestRefreshTokenRotation(t *testing.T) {
	te, tm := newAuthApp(t)

	_, refresh1, _ := tm.GeneratePair(7)
	resp := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{
		"refreshToken": refresh1,
	})
	resp.AssertSuccess(t)

	newRefresh, _ := resp.Data()["refreshToken"].(string)

	// 用新令牌再刷一次
	resp2 := te.Do(http.MethodPost, "/api/v1/users/refresh", map[string]any{
		"refreshToken": newRefresh,
	})
	resp2.AssertSuccess(t)
}

// TestLogoutWithoutToken 缺少令牌登出应返回参数错误。
func TestLogoutWithoutToken(t *testing.T) {
	te, _ := newAuthApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/users/logout", nil)
	resp.AssertCode(t, 40003)
}

// TestLogoutRevokesToken 登出后令牌应立即失效。
func TestLogoutRevokesToken(t *testing.T) {
	te, tm := newAuthApp(t)

	headers := bearer(t, tm, 100)

	// 登出前可访问
	resp := te.DoWithHeaders(http.MethodGet, "/api/v1/users/1", nil, headers)
	if resp.Code == http.StatusUnauthorized {
		t.Fatal("登出前令牌应有效")
	}

	// 登出
	logoutResp := te.DoWithHeaders(http.MethodPost, "/api/v1/users/logout", nil, headers)
	logoutResp.AssertSuccess(t)

	// 登出后应 401
	resp2 := te.DoWithHeaders(http.MethodGet, "/api/v1/users/1", nil, headers)
	resp2.AssertHTTPStatus(t, http.StatusUnauthorized)
}

// TestLogoutRequiresAuth 登出接口本身需要鉴权。
func TestLogoutRequiresAuth(t *testing.T) {
	te, _ := newAuthApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/users/logout", nil)
	resp.AssertHTTPStatus(t, http.StatusUnauthorized)
}

// TestRevokedTokenRejectedByMiddleware 被吊销的令牌应被中间件拒绝。
func TestRevokedTokenRejectedByMiddleware(t *testing.T) {
	te, tm := newAuthApp(t)

	headers := bearer(t, tm, 200)

	// 先确认有效
	resp := te.DoWithHeaders(http.MethodGet, "/api/v1/users/1", nil, headers)
	if resp.Code == http.StatusUnauthorized {
		t.Fatal("令牌初始应有效")
	}

	// 直接吊销
	token := headers["Authorization"][len("Bearer "):]
	if err := tm.Revoke(token); err != nil {
		t.Fatalf("吊销失败: %v", err)
	}

	// 应被拒绝
	resp2 := te.DoWithHeaders(http.MethodGet, "/api/v1/users/1", nil, headers)
	resp2.AssertHTTPStatus(t, http.StatusUnauthorized)
}

// TestRefreshTokenNotAcceptedByMiddleware 刷新令牌不能直接访问业务接口。
func TestRefreshTokenNotAcceptedByMiddleware(t *testing.T) {
	te, tm := newAuthApp(t)

	_, refresh, _ := tm.GeneratePair(1)

	resp := te.DoWithHeaders(http.MethodGet, "/api/v1/users/1", nil, map[string]string{
		"Authorization": "Bearer " + refresh,
	})
	resp.AssertHTTPStatus(t, http.StatusUnauthorized)
}
