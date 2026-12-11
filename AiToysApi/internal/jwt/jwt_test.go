package jwt_test

import (
	"errors"
	"strings"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"

	gojwt "github.com/golang-jwt/jwt/v5"
)

const testSecret = "test-secret-key-for-unit-tests"

// TestGenerateAndParse 签发的令牌应能被自己解析。
func TestGenerateAndParse(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	token, err := tm.Generate(1001)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}
	if token == "" {
		t.Fatal("令牌不能为空")
	}

	claims, err := tm.Parse(token)
	if err != nil {
		t.Fatalf("解析失败: %v", err)
	}
	if claims.UserID() != 1001 {
		t.Fatalf("用户 ID 不匹配: 期望 1001, 实际 %d", claims.UserID())
	}
}

// TestTokenHasThreeSegments 令牌应为标准三段式 JWT。
func TestTokenHasThreeSegments(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	token, err := tm.Generate(1)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		t.Fatalf("令牌段数不匹配: 期望 3, 实际 %d", len(parts))
	}
	for i, p := range parts {
		if p == "" {
			t.Fatalf("第 %d 段为空", i)
		}
	}
}

// TestExpiredToken 过期令牌应被拒绝。
func TestExpiredToken(t *testing.T) {
	// TTL 为 1 纳秒，签发后立即过期
	tm := jwt.NewTokenManager(testSecret, time.Nanosecond)

	token, err := tm.Generate(1)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}
	time.Sleep(2 * time.Millisecond)

	_, err = tm.Parse(token)
	if !errors.Is(err, jwt.ErrExpired) {
		t.Fatalf("应返回过期错误: 实际 %v", err)
	}
}

// TestWrongSecret 其他密钥签发的令牌应被拒绝。
func TestWrongSecret(t *testing.T) {
	signer := jwt.NewTokenManager(testSecret, time.Hour)
	verifier := jwt.NewTokenManager("another-secret", time.Hour)

	token, err := signer.Generate(1)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	_, err = verifier.Parse(token)
	if !errors.Is(err, jwt.ErrSignature) {
		t.Fatalf("应返回签名错误: 实际 %v", err)
	}
}

// TestTamperedPayload 篡改载荷应被拒绝。
func TestTamperedPayload(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	token, err := tm.Generate(1)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	parts := strings.Split(token, ".")
	// 篡改载荷段
	parts[1] = "eyJzdWIiOiI5OTk5OSJ9"

	_, err = tm.Parse(strings.Join(parts, "."))
	if err == nil {
		t.Fatal("篡改后的令牌应被拒绝")
	}
}

// TestAlgNoneDowngrade alg=none 降级攻击应被拒绝。
func TestAlgNoneDowngrade(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	// 构造 header={"alg":"none","typ":"JWT"}，载荷 {"sub":"1"}
	// base64url 无填充编码
	const noneHeader = "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0"
	const payload = "eyJzdWIiOiIxIn0"
	// 空签名
	token := noneHeader + "." + payload + "."

	_, err := tm.Parse(token)
	if err == nil {
		t.Fatal("alg=none 令牌必须被拒绝")
	}
}

// TestMalformedTokens 格式非法的令牌应被拒绝。
func TestMalformedTokens(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	cases := []struct {
		name  string
		token string
	}{
		{"空串", ""},
		{"只有一段", "abc"},
		{"只有两段", "abc.def"},
		{"四段", "a.b.c.d"},
		{"垃圾串", "not-a-jwt-at-all"},
		{"非法 base64", "!!!.!!!.!!!"},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			if _, err := tm.Parse(c.token); err == nil {
				t.Fatalf("应被拒绝: %s", c.token)
			}
		})
	}
}

// TestEmptySecret 空密钥不能签发也不能校验。
func TestEmptySecret(t *testing.T) {
	tm := jwt.NewTokenManager("", time.Hour)

	if _, err := tm.Generate(1); !errors.Is(err, jwt.ErrEmptySecret) {
		t.Fatalf("应返回空密钥错误: 实际 %v", err)
	}
	if _, err := tm.Parse("a.b.c"); !errors.Is(err, jwt.ErrEmptySecret) {
		t.Fatalf("应返回空密钥错误: 实际 %v", err)
	}
}

// TestInvalidUserID 非正数用户 ID 不能签发。
func TestInvalidUserID(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	for _, id := range []int64{0, -1, -999} {
		if _, err := tm.Generate(id); !errors.Is(err, jwt.ErrMissingSub) {
			t.Fatalf("用户 ID %d 应被拒绝: 实际 %v", id, err)
		}
	}
}

// TestValidate 校验接口应与 Parse 行为一致。
func TestValidate(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	token, err := tm.Generate(7)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	if err := tm.Validate(token); err != nil {
		t.Fatalf("有效令牌应通过: %v", err)
	}
	if err := tm.Validate("garbage"); err == nil {
		t.Fatal("无效令牌应失败")
	}
}

// TestUserIDHelper UserID 辅助方法。
func TestUserIDHelper(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	token, err := tm.Generate(2024)
	if err != nil {
		t.Fatalf("签发失败: %v", err)
	}

	uid, err := tm.UserID(token)
	if err != nil {
		t.Fatalf("提取用户 ID 失败: %v", err)
	}
	if uid != 2024 {
		t.Fatalf("用户 ID 不匹配: 期望 2024, 实际 %d", uid)
	}

	if _, err := tm.UserID("garbage"); err == nil {
		t.Fatal("无效令牌应返回错误")
	}
}

// TestDefaultTTL TTL ≤ 0 时应回退到默认值。
func TestDefaultTTL(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, 0)
	if tm.TTL() != jwt.DefaultTTL {
		t.Fatalf("应回退到默认 TTL: 期望 %v, 实际 %v", jwt.DefaultTTL, tm.TTL())
	}

	tm2 := jwt.NewTokenManager(testSecret, -time.Hour)
	if tm2.TTL() != jwt.DefaultTTL {
		t.Fatalf("应回退到默认 TTL: 期望 %v, 实际 %v", jwt.DefaultTTL, tm2.TTL())
	}

	tm3 := jwt.NewTokenManager(testSecret, 2*time.Hour)
	if tm3.TTL() != 2*time.Hour {
		t.Fatalf("应保留指定 TTL: 实际 %v", tm3.TTL())
	}
}

// TestTokenUniqueness 同一用户多次签发的令牌应各不相同（iat 精度可能相同，
// 但签名内容含 exp/iat，密钥与载荷组合下应唯一）。
func TestTokenUniqueness(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	seen := make(map[string]bool)
	for i := 0; i < 50; i++ {
		token, err := tm.Generate(1)
		if err != nil {
			t.Fatalf("签发失败: %v", err)
		}
		if seen[token] {
			t.Fatal("令牌重复")
		}
		seen[token] = true
	}
}

// TestDifferentUsersDifferentTokens 不同用户签发的令牌应不同且互相解析正确。
func TestDifferentUsersDifferentTokens(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	tokenA, _ := tm.Generate(1)
	tokenB, _ := tm.Generate(2)

	if tokenA == tokenB {
		t.Fatal("不同用户的令牌不应相同")
	}

	uidA, _ := tm.UserID(tokenA)
	uidB, _ := tm.UserID(tokenB)

	if uidA != 1 || uidB != 2 {
		t.Fatalf("用户 ID 串了: %d, %d", uidA, uidB)
	}
}

// TestTokenIDUnique 每个令牌应带唯一 jti。
func TestTokenIDUnique(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	ids := make(map[string]bool)
	for i := 0; i < 100; i++ {
		token, err := tm.Generate(1)
		if err != nil {
			t.Fatalf("签发失败: %v", err)
		}

		claims, err := tm.Parse(token)
		if err != nil {
			t.Fatalf("解析失败: %v", err)
		}
		if claims.ID == "" {
			t.Fatal("令牌缺少 jti")
		}
		if ids[claims.ID] {
			t.Fatalf("jti 重复: %s", claims.ID)
		}
		ids[claims.ID] = true
	}
}

// TestClaimsUserIDInvalidSubject Subject 非数字时应返回 0。
func TestClaimsUserIDInvalidSubject(t *testing.T) {
	claims := &jwt.Claims{}
	if claims.UserID() != 0 {
		t.Fatalf("空 Subject 应返回 0: 实际 %d", claims.UserID())
	}

	claims.Subject = "not-a-number"
	if claims.UserID() != 0 {
		t.Fatalf("非数字 Subject 应返回 0: 实际 %d", claims.UserID())
	}

	claims.Subject = "12345"
	if claims.UserID() != 12345 {
		t.Fatalf("数字 Subject 应正确解析: 实际 %d", claims.UserID())
	}
}

// TestTokenMissingSubject 缺少 sub 的令牌应被拒绝。
//
// 用上游库直接构造一个只有 iat/exp、没有 sub 的令牌，再用本包校验。
func TestTokenMissingSubject(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	now := time.Now()
	raw := gojwt.NewWithClaims(gojwt.SigningMethodHS256, gojwt.RegisteredClaims{
		IssuedAt:  gojwt.NewNumericDate(now),
		ExpiresAt: gojwt.NewNumericDate(now.Add(time.Hour)),
	})
	signed, err := raw.SignedString([]byte(testSecret))
	if err != nil {
		t.Fatalf("签名失败: %v", err)
	}

	_, err = tm.Parse(signed)
	if err == nil {
		t.Fatal("缺少 sub 的令牌应被拒绝")
	}
}

// TestParseInvalidAlgHeader alg 为非 HMAC 时应被拒绝。
func TestParseInvalidAlgHeader(t *testing.T) {
	tm := jwt.NewTokenManager(testSecret, time.Hour)

	// 构造 header={"alg":"HS512"} 但用 HS256 密钥签名 → 密钥长度不匹配会报错，
	// 更重要的是算法不在允许列表内，必须被拒绝。
	now := time.Now()
	raw := gojwt.NewWithClaims(gojwt.SigningMethodHS512, gojwt.RegisteredClaims{
		Subject:   "1",
		IssuedAt:  gojwt.NewNumericDate(now),
		ExpiresAt: gojwt.NewNumericDate(now.Add(time.Hour)),
	})
	signed, err := raw.SignedString([]byte(testSecret))
	if err != nil {
		t.Fatalf("签名失败: %v", err)
	}

	_, err = tm.Parse(signed)
	if !errors.Is(err, jwt.ErrInvalidAlg) {
		t.Fatalf("应返回算法错误: 实际 %v", err)
	}
}
