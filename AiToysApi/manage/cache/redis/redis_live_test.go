package redis

import (
	"context"
	"os"
	"testing"
)

// liveConfig 返回本机 Redis 配置。
func liveConfig(t *testing.T) Config {
	t.Helper()
	addr := os.Getenv("TEST_REDIS_ADDR")
	if addr == "" {
		addr = "localhost:6379"
	}
	return Config{Addr: addr, Password: os.Getenv("TEST_REDIS_PASSWORD")}
}

// TestInitAndPing 真实 Redis 可连接并能 PING；未启动时跳过。
func TestInitAndPing(t *testing.T) {
	m := &Manager{}
	m.SetConfig(liveConfig(t))
	if err := m.Init(); err != nil {
		t.Skipf("本机 Redis 不可用，跳过集成测试: %v", err)
	}
	defer m.Close()

	if err := m.Ping(context.Background()); err != nil {
		t.Fatalf("Ping 失败: %v", err)
	}
}
