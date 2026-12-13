package jwt

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/redis/go-redis/v9"
)

// liveRedisClient 连接本机 Redis，不可用时跳过测试。
func liveRedisClient(t *testing.T) *redis.Client {
	t.Helper()
	addr := os.Getenv("TEST_REDIS_ADDR")
	if addr == "" {
		addr = "localhost:6379"
	}
	client := redis.NewClient(&redis.Options{Addr: addr, Password: os.Getenv("TEST_REDIS_PASSWORD")})
	if err := client.Ping(context.Background()).Err(); err != nil {
		client.Close()
		t.Skipf("本机 Redis 不可用，跳过集成测试: %v", err)
	}
	t.Cleanup(func() { client.Close() })
	return client
}

// TestRedisRevokeStoreRoundTrip 吊销写入后可读，过期后自动失效。
func TestRedisRevokeStoreRoundTrip(t *testing.T) {
	client := liveRedisClient(t)
	store := NewRedisRevokeStore(client)
	jti := "test-jti-" + time.Now().Format("150405.000000")

	if revoked, err := store.IsRevoked(jti); err != nil || revoked {
		t.Fatalf("未吊销时应为 false: %v %v", revoked, err)
	}

	if err := store.Revoke(jti, time.Now().Add(time.Minute)); err != nil {
		t.Fatalf("吊销写入失败: %v", err)
	}
	if revoked, err := store.IsRevoked(jti); err != nil || !revoked {
		t.Fatalf("吊销后应为 true: %v %v", revoked, err)
	}

	client.Del(context.Background(), revokedKeyPrefix+jti)
	if revoked, _ := store.IsRevoked(jti); revoked {
		t.Fatal("删除后不应再命中")
	}
}

// TestRedisRevokeStoreExpired 已过期的令牌不写入。
func TestRedisRevokeStoreExpired(t *testing.T) {
	client := liveRedisClient(t)
	store := NewRedisRevokeStore(client)
	jti := "expired-jti-" + time.Now().Format("150405.000000")

	if err := store.Revoke(jti, time.Now().Add(-time.Minute)); err != nil {
		t.Fatalf("过期写入应静默成功: %v", err)
	}
	if revoked, _ := store.IsRevoked(jti); revoked {
		t.Fatal("过期令牌不应命中")
	}
}

// TestRedisRevokerAcrossInstances 两个实例共享同一 Redis 黑名单。
func TestRedisRevokerAcrossInstances(t *testing.T) {
	client := liveRedisClient(t)
	jti := "shared-jti-" + time.Now().Format("150405.000000")
	t.Cleanup(func() { client.Del(context.Background(), revokedKeyPrefix+jti) })

	a := NewSharedRevoker(NewRedisRevokeStore(client))
	b := NewSharedRevoker(NewRedisRevokeStore(client))

	a.Revoke(jti, time.Now().Add(time.Minute))
	if !b.IsRevoked(jti) {
		t.Fatal("另一实例应看到吊销")
	}
}
