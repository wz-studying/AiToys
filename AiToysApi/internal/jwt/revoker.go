package jwt

import (
	"sync"
	"time"
)

type Revoker struct {
	mu     sync.RWMutex
	store  map[string]time.Time // jti → 过期时间
	closed bool
}

// NewRevoker 创建吊销器。
func NewRevoker() *Revoker {
	return &Revoker{
		store: make(map[string]time.Time),
	}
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

// IsRevoked 判断令牌是否已被吊销。
func (r *Revoker) IsRevoked(tokenID string) bool {
	if tokenID == "" {
		return false
	}

	r.mu.RLock()
	expiresAt, ok := r.store[tokenID]
	r.mu.RUnlock()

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
