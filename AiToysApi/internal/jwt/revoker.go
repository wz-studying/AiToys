package jwt

import (
	"sync"
	"time"
)

// Revoker 令牌吊销器（黑名单）。
//
// JWT 是无状态的 —— 服务端无法主动让一个已签发的令牌失效。
// 本实现通过维护一份「已吊销 jti + 过期时间」的黑名单解决：
//   - 吊销时记录 jti 及其原本的过期时间
//   - 校验令牌时先查黑名单，命中即拒绝
//   - 定期清理已过期条目，避免黑名单无限增长
//
// 内存实现适用于单实例部署。多实例部署应把黑名单换成 Redis 等共享存储
// （Store 接口已为此预留）。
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

// Revoke 吊销一个令牌。
//
// tokenID 为令牌的 jti；expiresAt 为令牌自身的过期时间
// （黑名单条目保留到令牌自然过期即可，之后清理无意义）。
//
// 若 jti 为空则不做任何事（无法吊销没有唯一标识的令牌）。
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

// Close 清空黑名单并停止接受新的吊销请求。
//
// 用于服务优雅退出时释放内存。
func (r *Revoker) Close() {
	r.mu.Lock()
	defer r.mu.Unlock()

	r.closed = true
	r.store = make(map[string]time.Time)
}
