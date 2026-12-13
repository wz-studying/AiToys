// Package redis 分布式缓存与共享状态，覆盖限流、令牌吊销、统计缓存三类场景。
package redis

import (
	"context"
	"errors"
	"fmt"
	"log"
	"sync"
	"time"

	goredis "github.com/redis/go-redis/v9"
)

// 启动连接重试策略。
const (
	connectMaxAttempts = 3
	connectRetryDelay  = time.Second
	dialTimeout        = 5 * time.Second
	defaultPoolSize    = 10
)

// Config Redis 连接配置，由配置管理器装配。
type Config struct {
	Addr     string
	Password string
	DB       int
	PoolSize int
}

func (c Config) validate() error {
	if c.Addr == "" {
		return errors.New("REDIS_ADDR 未配置")
	}
	return nil
}

// Manager Redis 客户端管理器（单例）。
type Manager struct {
	mu     sync.RWMutex
	client *goredis.Client
	cfg    Config
}

var (
	once    sync.Once
	manager *Manager
)

// GetManager 获取 Redis 管理器单例。
func GetManager() *Manager {
	once.Do(func() {
		manager = &Manager{}
	})
	return manager
}

// SetConfig 写入连接配置。
func (m *Manager) SetConfig(cfg Config) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.cfg = cfg
}

// Init 建立连接并 PING 校验。
// 失败重试 connectMaxAttempts 次，仍失败则返回错误由调用方终止启动。
func (m *Manager) Init() error {
	m.mu.Lock()
	cfg := m.cfg
	m.mu.Unlock()

	if err := cfg.validate(); err != nil {
		return err
	}

	poolSize := cfg.PoolSize
	if poolSize <= 0 {
		poolSize = defaultPoolSize
	}

	client := goredis.NewClient(&goredis.Options{
		Addr:         cfg.Addr,
		Password:     cfg.Password,
		DB:           cfg.DB,
		PoolSize:     poolSize,
		DialTimeout:  dialTimeout,
		ReadTimeout:  dialTimeout,
		WriteTimeout: dialTimeout,
	})

	var lastErr error
	for attempt := 1; attempt <= connectMaxAttempts; attempt++ {
		ctx, cancel := context.WithTimeout(context.Background(), dialTimeout)
		lastErr = client.Ping(ctx).Err()
		cancel()
		if lastErr == nil {
			m.mu.Lock()
			m.client = client
			m.mu.Unlock()
			log.Printf("Redis 连接成功: %s (第 %d 次尝试)", cfg.Addr, attempt)
			return nil
		}
		log.Printf("Redis 连接失败: %v (第 %d/%d 次)", lastErr, attempt, connectMaxAttempts)
		if attempt < connectMaxAttempts {
			time.Sleep(connectRetryDelay)
		}
	}

	_ = client.Close()
	return fmt.Errorf("Redis 连接失败，已重试 %d 次: %w", connectMaxAttempts, lastErr)
}

// Client 获取客户端，未初始化返回错误。
func (m *Manager) Client() (*goredis.Client, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	if m.client == nil {
		return nil, errors.New("Redis 未初始化")
	}
	return m.client, nil
}

// MustClient 获取客户端，未初始化时 panic（仅限启动期已校验的场景）。
func (m *Manager) MustClient() *goredis.Client {
	client, err := m.Client()
	if err != nil {
		panic(err)
	}
	return client
}

// Ping 检查连接。
func (m *Manager) Ping(ctx context.Context) error {
	client, err := m.Client()
	if err != nil {
		return err
	}
	return client.Ping(ctx).Err()
}

// Close 关闭客户端。
func (m *Manager) Close() error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.client == nil {
		return nil
	}
	err := m.client.Close()
	m.client = nil
	return err
}
