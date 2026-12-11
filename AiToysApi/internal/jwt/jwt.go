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
