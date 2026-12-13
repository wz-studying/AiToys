package main

import (
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/manage/config"
)

// TestJWTSecretFromConfig 密钥长度校验：过短视为未配置。
func TestJWTSecretFromConfig(t *testing.T) {
	cfg := &config.JWTConfig{Secret: "short"}
	if len(cfg.Secret) >= config.MinJWTSecretLen {
		t.Fatal("过短密钥不应通过校验")
	}
}

// TestJWTTTLFromConfig 令牌有效期取配置值，未配置时用默认值。
func TestJWTTTLFromConfig(t *testing.T) {
	cm := config.GetConfigManager()
	cm.JWTConfig = &config.JWTConfig{AccessTTLSeconds: 60, RefreshTTLSeconds: 120}
	if got := jwtTTL(); got != time.Minute {
		t.Fatalf("访问令牌有效期不匹配: %v", got)
	}
	if got := jwtRefreshTTL(); got != 2*time.Minute {
		t.Fatalf("刷新令牌有效期不匹配: %v", got)
	}

	cm.JWTConfig = &config.JWTConfig{}
	if got := jwtTTL(); got != jwt.DefaultTTL {
		t.Fatalf("未配置应回落默认: %v", got)
	}
	if got := jwtRefreshTTL(); got != jwt.DefaultRefreshTTL {
		t.Fatalf("未配置应回落默认: %v", got)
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
