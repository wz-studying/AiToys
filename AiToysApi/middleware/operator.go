package middleware

import (
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

const ContextUserIDKey = "userID"

func OperatorIdentity() gin.HandlerFunc {
	return func(c *gin.Context) {
		if uid, ok := extractOperatorID(c); ok {
			c.Set(ContextUserIDKey, uid)
		}
		c.Next()
	}
}

// extractOperatorID 从请求头中提取操作人 ID。
func extractOperatorID(c *gin.Context) (int64, bool) {
	// 优先 Authorization: Bearer <userID>
	if auth := c.GetHeader("Authorization"); auth != "" {
		if raw, found := strings.CutPrefix(auth, "Bearer "); found {
			if uid, ok := parsePositiveInt64(strings.TrimSpace(raw)); ok {
				return uid, true
			}
		}
	}

	// 退而求其次：X-User-Id 头
	if raw := strings.TrimSpace(c.GetHeader("X-User-Id")); raw != "" {
		if uid, ok := parsePositiveInt64(raw); ok {
			return uid, true
		}
	}

	return 0, false
}

// parsePositiveInt64 解析正整数 ID，非法或非正数返回 false。
func parsePositiveInt64(s string) (int64, bool) {
	if s == "" {
		return 0, false
	}
	v, err := strconv.ParseInt(s, 10, 64)
	if err != nil || v <= 0 {
		return 0, false
	}
	return v, true
}
