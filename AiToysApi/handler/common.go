package handler

import (
	"errors"
	"net/http"
	"strconv"

	"aitoys/aitoysapi/middleware"
	"aitoys/aitoysapi/service"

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

func requireOwner(c *gin.Context, ownerID int64) bool {
	operatorID := GetOperatorID(c)
	if operatorID <= 0 {
		return true
	}
	if ownerID != operatorID {
		Fail(c, 50004, "资源不存在")
		return false
	}
	return true
}

// requireSelf 校验路径中的用户 ID 是当前登录用户本人。
func requireSelf(c *gin.Context, userID int64) bool {
	return requireOwner(c, userID)
}

// parsePathID 解析路径参数中的 int64 ID。
func parsePathID(c *gin.Context, name string) (int64, bool) {
	raw := c.Param(name)
	id, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || id <= 0 {
		Fail(c, 40001, "ID格式错误")
		return 0, false
	}
	return id, true
}

func failService(c *gin.Context, err error) {
	switch {
	case errors.Is(err, service.ErrNotFound),
		errors.Is(err, service.ErrPointsAccountNotFound):
		Fail(c, 50004, err.Error())
	case errors.Is(err, service.ErrInsufficientPoints),
		errors.Is(err, service.ErrAlreadyCheckedIn):
		Fail(c, 50003, err.Error())
	default:
		Fail(c, 50001, err.Error())
	}
}