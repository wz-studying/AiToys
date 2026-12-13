package jwt

import (
	"context"
	"time"

	"github.com/redis/go-redis/v9"
)

// revokedKeyPrefix 吊销键前缀，值为过期时间戳。
const revokedKeyPrefix = "token:revoked:"

// RedisRevokeStore 基于 Redis 的共享吊销存储。
// 键带 TTL，过期后由 Redis 自动清理，无需定时任务。
type RedisRevokeStore struct {
	client *redis.Client
}

// NewRedisRevokeStore 创建 Redis 吊销存储。
func NewRedisRevokeStore(client *redis.Client) *RedisRevokeStore {
	return &RedisRevokeStore{client: client}
}

// Revoke 写入吊销标记，TTL 取令牌剩余有效期。
func (s *RedisRevokeStore) Revoke(tokenID string, expiresAt time.Time) error {
	ttl := time.Until(expiresAt)
	if ttl <= 0 {
		return nil
	}
	return s.client.Set(context.Background(), revokedKeyPrefix+tokenID, expiresAt.Unix(), ttl).Err()
}

// IsRevoked 判断令牌是否仍在吊销有效期。
func (s *RedisRevokeStore) IsRevoked(tokenID string) (bool, error) {
	exp, err := s.client.Get(context.Background(), revokedKeyPrefix+tokenID).Int64()
	if err == redis.Nil {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return time.Unix(exp, 0).After(time.Now()), nil
}

// Cleanup Redis 依赖 TTL 自动过期，无需主动清理。
func (s *RedisRevokeStore) Cleanup() (int, error) {
	return 0, nil
}
