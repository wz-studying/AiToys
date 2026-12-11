package main

import (
	"strings"
	"testing"
	"time"
)

// TestJWTSecretMissing 未配置密钥时应拒绝启动。
func TestJWTSecretMissing(t *testing.T) {
	t.Setenv("JWT_SECRET", "")
	if _, err := jwtSecret(); err == nil {
		t.Fatal("缺少 JWT_SECRET 时应返回错误")
	}
}

// TestJWTSecretTooShort 密钥过短时应拒绝启动。
func TestJWTSecretTooShort(t *testing.T) {
	t.Setenv("JWT_SECRET", strings.Repeat("a", minJWTSecretLen-1))
	if _, err := jwtSecret(); err == nil {
		t.Fatal("密钥过短时应返回错误")
	}
}

// TestJWTSecretValid 合法密钥应原样返回。
func TestJWTSecretValid(t *testing.T) {
	secret := strings.Repeat("k", minJWTSecretLen)
	t.Setenv("JWT_SECRET", secret)
	got, err := jwtSecret()
	if err != nil {
		t.Fatalf("合法密钥不应报错: %v", err)
	}
	if got != secret {
		t.Fatalf("密钥不匹配: %q", got)
	}
}

// TestJWTSecretFromTTLEnv 令牌有效期可由环境变量覆盖，非法值回落默认。
func TestJWTSecretFromTTLEnv(t *testing.T) {
	t.Setenv("JWT_TTL_SECONDS", "60")
	if got := jwtTTL(); got != time.Minute {
		t.Fatalf("访问令牌有效期不匹配: %v", got)
	}

	t.Setenv("JWT_TTL_SECONDS", "abc")
	if got := jwtTTL(); got <= 0 {
		t.Fatalf("非法值应回落默认: %v", got)
	}
}

// TestRateLimitEnvOverride 限流参数可由环境变量覆盖，非法值回落默认。
func TestRateLimitEnvOverride(t *testing.T) {
	t.Setenv("RATE_LIMIT_RPS", "50")
	if got := rateLimitRPS(); got != 50 {
		t.Fatalf("RPS 不匹配: %v", got)
	}
	t.Setenv("RATE_LIMIT_RPS", "-1")
	if got := rateLimitRPS(); got != defaultRateLimitRPS {
		t.Fatalf("非法值应回落默认: %v", got)
	}

	t.Setenv("RATE_LIMIT_BURST", "10")
	if got := rateLimitBurst(); got != 10 {
		t.Fatalf("Burst 不匹配: %d", got)
	}
}
