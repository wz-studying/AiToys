package jwt_test

import (
	"errors"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"
)

// TestGeneratePair 签发的令牌对应两个不同类型的令牌。
func TestGeneratePair(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)

	access, refresh, err := tm.GeneratePair(100)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}
	if access == refresh {
		t.Fatal("访问令牌与刷新令牌不应相同")
	}

	accessClaims, err := tm.ParseAccess(access)
	if err != nil {
		t.Fatalf("解析访问令牌失败: %v", err)
	}
	if accessClaims.TokenType() != jwt.TokenTypeAccess {
		t.Fatalf("访问令牌类型不匹配: %v", accessClaims.TokenType())
	}
	if accessClaims.UserID() != 100 {
		t.Fatalf("用户 ID 不匹配: %d", accessClaims.UserID())
	}

	refreshClaims, err := tm.ParseRefresh(refresh)
	if err != nil {
		t.Fatalf("解析刷新令牌失败: %v", err)
	}
	if refreshClaims.TokenType() != jwt.TokenTypeRefresh {
		t.Fatalf("刷新令牌类型不匹配: %v", refreshClaims.TokenType())
	}
	if refreshClaims.UserID() != 100 {
		t.Fatalf("用户 ID 不匹配: %d", refreshClaims.UserID())
	}
}

// TestParseAccessRejectsRefresh 访问令牌解析器应拒绝刷新令牌。
func TestParseAccessRejectsRefresh(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)

	_, refresh, _ := tm.GeneratePair(1)

	if _, err := tm.ParseAccess(refresh); !errors.Is(err, jwt.ErrNotAccessToken) {
		t.Fatalf("应拒绝刷新令牌: 实际 %v", err)
	}
}

// TestParseRefreshRejectsAccess 刷新令牌解析器应拒绝访问令牌。
func TestParseRefreshRejectsAccess(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)

	access, _, _ := tm.GeneratePair(1)

	if _, err := tm.ParseRefresh(access); !errors.Is(err, jwt.ErrNotRefreshToken) {
		t.Fatalf("应拒绝访问令牌: 实际 %v", err)
	}
}

// TestAccessRefreshTTL 访问令牌与刷新令牌有效期应各自独立。
func TestAccessRefreshTTL(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, 15*time.Minute, 30*24*time.Hour)

	if tm.AccessTTL() != 15*time.Minute {
		t.Fatalf("访问令牌 TTL 不匹配: %v", tm.AccessTTL())
	}
	if tm.RefreshTTL() != 30*24*time.Hour {
		t.Fatalf("刷新令牌 TTL 不匹配: %v", tm.RefreshTTL())
	}
	// TTL() 是 AccessTTL 的别名，保持向后兼容
	if tm.TTL() != tm.AccessTTL() {
		t.Fatalf("TTL 应等于 AccessTTL: %v vs %v", tm.TTL(), tm.AccessTTL())
	}
}

// TestAccessTokenExpiresBeforeRefresh 访问令牌应比刷新令牌先过期。
func TestAccessTokenExpiresBeforeRefresh(t *testing.T) {
	// 访问令牌 50ms，刷新令牌 1 小时
	tm := jwt.NewTokenManagerWithRefresh(testSecret, 50*time.Millisecond, time.Hour)

	access, refresh, err := tm.GeneratePair(1)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	time.Sleep(120 * time.Millisecond)

	if _, err := tm.Parse(access); !errors.Is(err, jwt.ErrExpired) {
		t.Fatalf("访问令牌应已过期: 实际 %v", err)
	}
	if _, err := tm.Parse(refresh); err != nil {
		t.Fatalf("刷新令牌不应过期: %v", err)
	}
}

// TestRevokeMakesTokenInvalid 吊销后令牌应立即失效。
func TestRevokeMakesTokenInvalid(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)
	tm.SetRevoker(jwt.NewRevoker())

	token, err := tm.GenerateAccess(1)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	// 吊销前有效
	if _, err := tm.Parse(token); err != nil {
		t.Fatalf("吊销前应有效: %v", err)
	}

	if err := tm.Revoke(token); err != nil {
		t.Fatalf("吊销失败: %v", err)
	}

	// 吊销后立即失效
	_, err = tm.Parse(token)
	if !errors.Is(err, jwt.ErrRevoked) {
		t.Fatalf("应返回吊销错误: 实际 %v", err)
	}
}

// TestRevokeWithoutRevoker 未配置吊销器时吊销应报错。
func TestRevokeWithoutRevoker(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)

	token, _ := tm.GenerateAccess(1)

	if err := tm.Revoke(token); !errors.Is(err, jwt.ErrNoRevoker) {
		t.Fatalf("应返回无吊销器错误: 实际 %v", err)
	}
}

// TestRevokeInvalidToken 吊销无效令牌应返回其原始错误。
func TestRevokeInvalidToken(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)
	tm.SetRevoker(jwt.NewRevoker())

	if err := tm.Revoke("garbage"); err == nil {
		t.Fatal("无效令牌吊销应失败")
	}
}

// TestRevokeClaims 吊销器可直接吊销载荷。
func TestRevokeClaims(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)
	revoker := jwt.NewRevoker()
	tm.SetRevoker(revoker)

	token, _ := tm.GenerateAccess(1)
	claims, err := tm.Parse(token)
	if err != nil {
		t.Fatalf("解析失败: %v", err)
	}

	revoker.RevokeClaims(claims)

	if !revoker.IsRevoked(claims.ID) {
		t.Fatal("令牌应已被吊销")
	}
	if _, err := tm.Parse(token); !errors.Is(err, jwt.ErrRevoked) {
		t.Fatalf("应返回吊销错误: 实际 %v", err)
	}
}

// TestRevokeNilClaims 吊销 nil 载荷不应 panic。
func TestRevokeNilClaims(t *testing.T) {
	revoker := jwt.NewRevoker()
	revoker.RevokeClaims(nil) // 不应 panic
}

// TestRevokeEmptyID 空 jti 不应被记录。
func TestRevokeEmptyID(t *testing.T) {
	revoker := jwt.NewRevoker()
	revoker.Revoke("", time.Now().Add(time.Hour))

	if revoker.Len() != 0 {
		t.Fatalf("空 jti 不应入库: %d", revoker.Len())
	}
	if revoker.IsRevoked("") {
		t.Fatal("空 jti 不应被视为已吊销")
	}
}

// TestRevokerCleanup 过期条目应被清理。
func TestRevokerCleanup(t *testing.T) {
	revoker := jwt.NewRevoker()

	revoker.Revoke("expired-token", time.Now().Add(-time.Minute))
	revoker.Revoke("valid-token", time.Now().Add(time.Hour))

	if revoker.Len() != 2 {
		t.Fatalf("初始条目数不匹配: %d", revoker.Len())
	}

	removed := revoker.Cleanup()
	if removed != 1 {
		t.Fatalf("应清理 1 条: %d", removed)
	}
	if revoker.Len() != 1 {
		t.Fatalf("剩余条目数不匹配: %d", revoker.Len())
	}
	if revoker.IsRevoked("expired-token") {
		t.Fatal("过期条目不应被视为已吊销")
	}
	if !revoker.IsRevoked("valid-token") {
		t.Fatal("未过期条目应仍被吊销")
	}
}

// TestRevokerClose 关闭后拒绝新的吊销请求。
func TestRevokerClose(t *testing.T) {
	revoker := jwt.NewRevoker()
	revoker.Revoke("token-1", time.Now().Add(time.Hour))
	revoker.Close()

	if revoker.Len() != 0 {
		t.Fatalf("关闭后黑名单应清空: %d", revoker.Len())
	}

	revoker.Revoke("token-2", time.Now().Add(time.Hour))
	if revoker.Len() != 0 {
		t.Fatalf("关闭后不应接受新条目: %d", revoker.Len())
	}
}

// TestRevokerConcurrent 并发吊销与查询不应 panic。
func TestRevokerConcurrent(t *testing.T) {
	revoker := jwt.NewRevoker()

	const workers = 50
	done := make(chan struct{})

	for i := 0; i < workers; i++ {
		go func(n int) {
			defer func() { done <- struct{}{} }()
			for j := 0; j < 20; j++ {
				id := "token-" + string(rune('a'+n%26)) + "-" + string(rune('0'+j%10))
				revoker.Revoke(id, time.Now().Add(time.Hour))
				revoker.IsRevoked(id)
				revoker.Len()
			}
		}(i)
	}

	for i := 0; i < workers; i++ {
		<-done
	}
}

// TestRevokedTokenStillValidUntilRevoked 未吊销的令牌不受影响。
func TestRevokedTokenStillValidUntilRevoked(t *testing.T) {
	tm := jwt.NewTokenManagerWithRefresh(testSecret, time.Hour, 24*time.Hour)
	revoker := jwt.NewRevoker()
	tm.SetRevoker(revoker)

	tokenA, _ := tm.GenerateAccess(1)
	tokenB, _ := tm.GenerateAccess(2)

	revoker.RevokeClaims(mustParse(t, tm, tokenA))

	if _, err := tm.Parse(tokenA); !errors.Is(err, jwt.ErrRevoked) {
		t.Fatalf("令牌 A 应已吊销: %v", err)
	}
	if _, err := tm.Parse(tokenB); err != nil {
		t.Fatalf("令牌 B 不受影响: %v", err)
	}
}

// mustParse 解析令牌，失败直接终止测试。
func mustParse(t *testing.T, tm *jwt.TokenManager, token string) *jwt.Claims {
	t.Helper()
	claims, err := tm.Parse(token)
	if err != nil {
		t.Fatalf("解析失败: %v", err)
	}
	return claims
}
