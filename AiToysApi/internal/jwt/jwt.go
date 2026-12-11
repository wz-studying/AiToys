// Package jwt 封装 JWT 签发与校验。
//
// 基于成熟依赖 github.com/golang-jwt/jwt/v5（Go 社区标准选择，
// 维护活跃、文档完善、已被无数项目采用），本包只做两件事：
//  1. 收敛项目的令牌语义（HS256 + exp + sub=用户ID）
//  2. 把库的哨兵错误翻译成业务可读的错误，避免调用方直接依赖上游库
package jwt

import (
	"crypto/rand"
	"encoding/binary"
	"errors"
	"strconv"
	"sync"
	"sync/atomic"
	"time"

	gojwt "github.com/golang-jwt/jwt/v5"
)

// DefaultTTL 默认访问令牌有效期。
const DefaultTTL = 24 * time.Hour

// DefaultRefreshTTL 默认刷新令牌有效期。
const DefaultRefreshTTL = 30 * 24 * time.Hour

// 错误定义（对上游库错误的统一包装）。
var (
	ErrMalformed   = errors.New("令牌格式错误")
	ErrSignature   = errors.New("令牌签名无效")
	ErrExpired     = errors.New("令牌已过期")
	ErrEmptySecret = errors.New("签名密钥不能为空")
	ErrMissingSub  = errors.New("令牌缺少用户标识")
	ErrInvalidAlg  = errors.New("不支持的签名算法")
	ErrEmptyToken  = errors.New("令牌不能为空")
	ErrRevoked     = errors.New("令牌已被吊销")
	ErrNoRevoker   = errors.New("未配置令牌吊销器")
)

// TokenManager 令牌管理器，负责签发与校验。
type TokenManager struct {
	secret     []byte
	ttl        time.Duration
	accessTTL  time.Duration
	refreshTTL time.Duration

	mu      sync.RWMutex
	revoker *Revoker
}

// NewTokenManager 创建令牌管理器。
//
// secret 为签名密钥，ttl 为令牌有效期；ttl ≤ 0 时使用 DefaultTTL。
func NewTokenManager(secret string, ttl time.Duration) *TokenManager {
	if ttl <= 0 {
		ttl = DefaultTTL
	}
	return &TokenManager{
		secret:     []byte(secret),
		ttl:        ttl,
		accessTTL:  ttl,
		refreshTTL: ttl,
	}
}

// NewTokenManagerWithRefresh 创建带独立刷新令牌有效期的令牌管理器。
//
// accessTTL 为访问令牌有效期，refreshTTL 为刷新令牌有效期
// （通常远长于访问令牌，如 15 分钟 vs 30 天）。
func NewTokenManagerWithRefresh(secret string, accessTTL, refreshTTL time.Duration) *TokenManager {
	if accessTTL <= 0 {
		accessTTL = DefaultTTL
	}
	if refreshTTL <= 0 {
		refreshTTL = DefaultRefreshTTL
	}
	return &TokenManager{
		secret:     []byte(secret),
		ttl:        accessTTL,
		accessTTL:  accessTTL,
		refreshTTL: refreshTTL,
	}
}

// TTL 返回访问令牌有效期。
func (m *TokenManager) TTL() time.Duration {
	return m.accessTTL
}

// AccessTTL 返回访问令牌有效期。
func (m *TokenManager) AccessTTL() time.Duration {
	return m.accessTTL
}

// RefreshTTL 返回刷新令牌有效期。
func (m *TokenManager) RefreshTTL() time.Duration {
	return m.refreshTTL
}

// tokenCounter 令牌自增计数器，保证 jti 单进程内唯一。
var tokenCounter atomic.Uint64

// newTokenID 生成唯一的令牌 ID。
//
// 组成：纳秒时间戳（十六进制） + 自增序号 + 随机数，保证跨进程也不会碰撞。
func newTokenID() string {
	seq := tokenCounter.Add(1)
	buf := make([]byte, 8)
	if _, err := rand.Read(buf); err != nil {
		// 随机数不可用时退化为仅用时间戳+序号
		buf = []byte{0, 0, 0, 0, 0, 0, 0, 0}
	}
	return strconv.FormatInt(time.Now().UnixNano(), 16) + "-" +
		strconv.FormatUint(seq, 16) + "-" +
		strconv.FormatUint(binary.BigEndian.Uint64(buf), 16)
}

// Parse 校验令牌并返回载荷。
//
// 校验顺序：格式 → 算法 → 签名 → 标准声明（exp 等）→ sub → 黑名单。
//
// 若令牌绑定了吊销器（Revoker），被吊销的令牌会在此被拒绝。
func (m *TokenManager) Parse(token string) (*Claims, error) {
	if token == "" {
		return nil, ErrEmptyToken
	}
	if len(m.secret) == 0 {
		return nil, ErrEmptySecret
	}

	claims := &Claims{}
	parsed, err := gojwt.ParseWithClaims(token, claims, func(t *gojwt.Token) (any, error) {
		// 固定算法校验，防止 alg=none / RS256 降级攻击
		if _, ok := t.Method.(*gojwt.SigningMethodHMAC); !ok {
			return nil, ErrInvalidAlg
		}
		if t.Method.Alg() != gojwt.SigningMethodHS256.Alg() {
			return nil, ErrInvalidAlg
		}
		return m.secret, nil
	})

	if err != nil {
		return nil, translateError(err)
	}
	if !parsed.Valid {
		return nil, ErrSignature
	}

	if claims.UserID() <= 0 {
		return nil, ErrMissingSub
	}

	// 黑名单校验：已吊销的令牌立即失效
	if m.revoker != nil && m.revoker.IsRevoked(claims.ID) {
		return nil, ErrRevoked
	}

	return claims, nil
}

// SetRevoker 绑定吊销器。
//
// 绑定后，被吊销的令牌在 Parse 时会被拒绝。
func (m *TokenManager) SetRevoker(r *Revoker) {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.revoker = r
}

// Revoker 返回当前绑定的吊销器（可能为 nil）。
func (m *TokenManager) Revoker() *Revoker {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return m.revoker
}

// Revoke 吊销一个令牌。
//
// 需要先通过 Parse 拿到载荷（拿到 jti 与过期时间），再交给吊销器。
// 令牌本身无效时返回错误。
func (m *TokenManager) Revoke(token string) error {
	revoker := m.Revoker()
	if revoker == nil {
		return ErrNoRevoker
	}

	claims, err := m.Parse(token)
	if err != nil {
		return err
	}
	revoker.RevokeClaims(claims)
	return nil
}

// Validate 校验令牌有效性，不返回载荷。
func (m *TokenManager) Validate(token string) error {
	_, err := m.Parse(token)
	return err
}

// UserID 从令牌中提取用户 ID。
func (m *TokenManager) UserID(token string) (int64, error) {
	claims, err := m.Parse(token)
	if err != nil {
		return 0, err
	}
	return claims.UserID(), nil
}

// translateError 把上游库错误翻译为本包错误。
//
// 注意：上游库会把 keyfunc 返回的错误 join 进 ErrTokenUnverifiable，
// 所以先匹配本包自己的错误（ErrInvalidAlg），再匹配上游库的哨兵错误。
func translateError(err error) error {
	switch {
	case errors.Is(err, ErrInvalidAlg):
		return ErrInvalidAlg
	case errors.Is(err, gojwt.ErrTokenExpired):
		return ErrExpired
	case errors.Is(err, gojwt.ErrTokenSignatureInvalid):
		return ErrSignature
	case errors.Is(err, gojwt.ErrTokenMalformed):
		return ErrMalformed
	case errors.Is(err, gojwt.ErrTokenUnverifiable):
		return ErrInvalidAlg
	case errors.Is(err, gojwt.ErrTokenInvalidClaims):
		return ErrExpired
	case errors.Is(err, gojwt.ErrTokenRequiredClaimMissing):
		return ErrMissingSub
	default:
		return err
	}
}
