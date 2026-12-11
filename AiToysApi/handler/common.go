package handler

import (
	"net/http"

	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
)

// Response 统一响应结构
type Response struct {
	Code    int         `json:"code"`
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

// Success 成功响应
func Success(c *gin.Context, data interface{}) {
	c.JSON(http.StatusOK, Response{
		Code:    0,
		Message: "success",
		Data:    data,
	})
}

// Fail 失败响应
func Fail(c *gin.Context, code int, message string) {
	c.JSON(http.StatusOK, Response{
		Code:    code,
		Message: message,
	})
}

// GetOperatorID 从上下文获取操作人ID
//
// 键名由 middleware.ContextUserIDKey 定义（middleware.OperatorIdentity 写入）。
func GetOperatorID(c *gin.Context) int64 {
	if uid, exists := c.Get(middleware.ContextUserIDKey); exists {
		if id, ok := uid.(int64); ok {
			return id
		}
	}
	return 0
}

// intErr 整数解析错误
type intErr struct{ s string }

func (e *intErr) Error() string { return e.s }

// scanInt64 将字符串解析为int64（避免引入strconv包冲突）
func scanInt64(s string, dst *int64) (int, error) {
	if s == "" {
		return 0, &intErr{"empty int"}
	}
	var v int64
	for _, c := range s {
		if c < '0' || c > '9' {
			return 0, &intErr{"invalid int: " + s}
		}
		v = v*10 + int64(c-'0')
	}
	*dst = v
	return len(s), nil
}

// ListResp 列表响应
type ListResp struct {
	List  interface{} `json:"list"`
	Total int64       `json:"total"`
}