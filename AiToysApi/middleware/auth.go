package middleware

import (
	"errors"
	"net/http"
	"strings"

	"aitoys/aitoysapi/internal/jwt"

	"github.com/gin-gonic/gin"
)

// CodeUnauthorized 未携带有效令牌时返回的业务码。
const CodeUnauthorized = 40003

// RequireAuth 强制鉴权中间件。
//
// 要求请求携带有效 Bearer 令牌，校验通过后把用户 ID 写入上下文
// （键名 ContextUserIDKey），下游 handler 可通过 handler.GetOperatorID 读取。
//
// 校验失败时中断请求，返回 HTTP 401 + 业务码 40003。
//
// 与 OperatorIdentity 的关系：RequireAuth 会**覆盖**上下文中的操作人身份，
// 以签名后的载荷为准，不信任请求头里的裸 ID。
func RequireAuth(tm *jwt.TokenManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		if tm == nil {
			abortUnauthorized(c, "鉴权未初始化")
			return
		}

		token := extractBearerToken(c)
		if token == "" {
			abortUnauthorized(c, "缺少认证令牌")
			return
		}

		claims, err := tm.ParseAccess(token)
		if err != nil {
			abortUnauthorized(c, authErrorMessage(err))
			return
		}

		// 令牌有效，覆盖身份
		c.Set(ContextUserIDKey, claims.UserID())
		c.Next()
	}
}

// extractBearerToken 从 Authorization 头提取 Bearer 令牌。
func extractBearerToken(c *gin.Context) string {
	auth := strings.TrimSpace(c.GetHeader("Authorization"))
	if auth == "" {
		return ""
	}
	raw, found := strings.CutPrefix(auth, "Bearer ")
	if !found {
		return ""
	}
	return strings.TrimSpace(raw)
}

// authErrorMessage 把认证错误映射为可读消息。
func authErrorMessage(err error) string {
	switch {
	case errors.Is(err, jwt.ErrExpired):
		return "令牌已过期"
	case errors.Is(err, jwt.ErrRevoked):
		return "令牌已被吊销"
	case errors.Is(err, jwt.ErrSignature):
		return "令牌签名无效"
	case errors.Is(err, jwt.ErrMalformed):
		return "令牌格式错误"
	case errors.Is(err, jwt.ErrInvalidAlg):
		return "令牌算法不受支持"
	case errors.Is(err, jwt.ErrNotAccessToken):
		return "需要访问令牌"
	case errors.Is(err, jwt.ErrMissingSub):
		return "令牌缺少用户标识"
	default:
		return "认证失败"
	}
}

// abortUnauthorized 中断请求并返回 401。
func abortUnauthorized(c *gin.Context, message string) {
	c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{
		"code":    CodeUnauthorized,
		"message": message,
	})
}
