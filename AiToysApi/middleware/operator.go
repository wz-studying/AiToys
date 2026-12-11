package middleware

import (
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"
)

// ContextUserIDKey 上下文 中存放操作人 ID 的键名。
//
// handler.GetOperatorID 依赖该键读取当前操作人。
const ContextUserIDKey = "userID"

// OperatorIdentity 操作人身份中间件。
//
// 从请求头解析当前操作人 ID 并写入 Gin 上下文，供下游 handler 读取
// （handler.GetOperatorID 读取 ContextUserIDKey）。
//
// 支持两种来源，按优先级：
//  1. Authorization: Bearer <userID>
//  2. X-User-Id: <userID>
//
// 解析失败或未携带时**不拦截请求**，仅不写入上下文 ——
// 是否强制鉴权由具体路由决定（当前项目尚未启用强制鉴权）。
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
