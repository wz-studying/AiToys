package jwt

import (
	"errors"
	"strconv"
	"time"

	gojwt "github.com/golang-jwt/jwt/v5"
)

// 刷新令牌相关错误。
var (
	// ErrNotRefreshToken 令牌类型不匹配（用访问令牌换刷新令牌）。
	ErrNotRefreshToken = errors.New("不是刷新令牌")
	// ErrNotAccessToken 令牌类型不匹配（用刷新令牌换访问令牌）。
	ErrNotAccessToken = errors.New("不是访问令牌")
)

// TokenType 令牌类型。
type TokenType string

const (
	// TokenTypeAccess 访问令牌 —— 携带用户身份，用于访问业务接口。
	TokenTypeAccess TokenType = "access"
	// TokenTypeRefresh 刷新令牌 —— 仅用于换取新的访问令牌。
	TokenTypeRefresh TokenType = "refresh"
)

type Claims struct {
	gojwt.RegisteredClaims

	// Type 令牌类型（access / refresh）。
	Type TokenType `json:"typ,omitempty"`
}

func (c *Claims) UserID() int64 {
	if c.Subject == "" {
		return 0
	}
	id, err := strconv.ParseInt(c.Subject, 10, 64)
	if err != nil {
		return 0
	}
	return id
}

func (c *Claims) TokenType() TokenType {
	if c.Type == "" {
		return TokenTypeAccess
	}
	return c.Type
}

// GenerateAccess 签发访问令牌。
func (m *TokenManager) GenerateAccess(userID int64) (string, error) {
	return m.generate(userID, TokenTypeAccess, m.accessTTL)
}

// GenerateRefresh 签发刷新令牌。
func (m *TokenManager) GenerateRefresh(userID int64) (string, error) {
	return m.generate(userID, TokenTypeRefresh, m.refreshTTL)
}

// Generate 签发访问令牌（等价于 GenerateAccess，保持向后兼容）。
func (m *TokenManager) Generate(userID int64) (string, error) {
	return m.GenerateAccess(userID)
}

// GeneratePair 一次性签发访问令牌 + 刷新令牌。
func (m *TokenManager) GeneratePair(userID int64) (access, refresh string, err error) {
	access, err = m.GenerateAccess(userID)
	if err != nil {
		return "", "", err
	}
	refresh, err = m.GenerateRefresh(userID)
	if err != nil {
		return "", "", err
	}
	return access, refresh, nil
}

func (m *TokenManager) ParseAccess(token string) (*Claims, error) {
	claims, err := m.Parse(token)
	if err != nil {
		return nil, err
	}
	if claims.TokenType() != TokenTypeAccess {
		return nil, ErrNotAccessToken
	}
	return claims, nil
}

func (m *TokenManager) ParseRefresh(token string) (*Claims, error) {
	claims, err := m.Parse(token)
	if err != nil {
		return nil, err
	}
	if claims.TokenType() != TokenTypeRefresh {
		return nil, ErrNotRefreshToken
	}
	return claims, nil
}

// generate 签发指定类型的令牌。
func (m *TokenManager) generate(userID int64, typ TokenType, ttl time.Duration) (string, error) {
	if len(m.secret) == 0 {
		return "", ErrEmptySecret
	}
	if userID <= 0 {
		return "", ErrMissingSub
	}

	now := time.Now()
	claims := &Claims{
		RegisteredClaims: gojwt.RegisteredClaims{
			ID:        newTokenID(),
			Subject:   strconv.FormatInt(userID, 10),
			IssuedAt:  gojwt.NewNumericDate(now),
			ExpiresAt: gojwt.NewNumericDate(now.Add(ttl)),
		},
		Type: typ,
	}

	token := gojwt.NewWithClaims(gojwt.SigningMethodHS256, claims)
	signed, err := token.SignedString(m.secret)
	if err != nil {
		return "", err
	}
	return signed, nil
}
