package jwt

import (
	"sync"
	"time"
)

// RevokeStore 吊销记录存储，多实例部署时由数据库实现共享。
type RevokeStore interface {
	// Revoke 记录令牌吊销，expiresAt 之后可清理。
	Revoke(tokenID string, expiresAt time.Time) error
	// IsRevoked 判断令牌是否仍在吊销有效期。
	IsRevoked(tokenID string) (bool, error)
	// Cleanup 清理已过期条目，返回清理条数。
	Cleanup() (int, error)
}

// Revoker 令牌吊销器。
// 未配置存储时退回进程内存，多实例部署需注入 RevokeStore。
type Revoker struct {
	mu     sync.RWMutex
	store  map[string]time.Time // jti → 过期时间
	shared RevokeStore
	closed bool
}

// NewRevoker 创建内存吊销器。
func NewRevoker() *Revoker {
	return &Revoker{
		store: make(map[string]time.Time),
	}
}

// NewSharedRevoker 创建基于共享存储的吊销器。
func NewSharedRevoker(store RevokeStore) *Revoker {
	return &Revoker{shared: store}
}

func (r *Revoker) Revoke(tokenID string, expiresAt time.Time) {
	if tokenID == "" {
		return
	}

	r.mu.Lock()
	defer r.mu.Unlock()

	if r.closed {
		return
	}
	if r.shared != nil {
		_ = r.shared.Revoke(tokenID, expiresAt)
		return
	}
	r.store[tokenID] = expiresAt
}

// RevokeClaims 吊销一个已解析的令牌载荷。
func (r *Revoker) RevokeClaims(claims *Claims) {
	if claims == nil {
		return
	}
	expiresAt := time.Now().Add(time.Hour)
	if claims.ExpiresAt != nil {
		expiresAt = claims.ExpiresAt.Time
	}
	r.Revoke(claims.ID, expiresAt)
}

func (r *Revoker) IsRevoked(tokenID string) bool {
	if tokenID == "" {
		return false
	}

	r.mu.RLock()
	shared := r.shared
	expiresAt, ok := r.store[tokenID]
	r.mu.RUnlock()

	if shared != nil {
		revoked, err := shared.IsRevoked(tokenID)
		if err != nil {
			return true
		}
		return revoked
	}

	if !ok {
		return false
	}

	// 条目已过期（令牌本身也已过期），视为未吊销
	if !expiresAt.After(time.Now()) {
		return false
	}
	return true
}

// Cleanup 清理已过期的黑名单条目，返回清理条数。
func (r *Revoker) Cleanup() int {
	now := time.Now()

	r.mu.Lock()
	defer r.mu.Unlock()

	if r.shared != nil {
		removed, _ := r.shared.Cleanup()
		return removed
	}

	removed := 0
	for id, expiresAt := range r.store {
		if !expiresAt.After(now) {
			delete(r.store, id)
			removed++
		}
	}
	return removed
}

// Len 返回当前黑名单条目数。
func (r *Revoker) Len() int {
	r.mu.RLock()
	defer r.mu.RUnlock()
	return len(r.store)
}

func (r *Revoker) Close() {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.closed = true
	r.store = make(map[string]time.Time)
}
