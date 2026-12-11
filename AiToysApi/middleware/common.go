package middleware

import (
	"log"
	"net/http"
	"strconv"
	"sync/atomic"
	"time"

	"github.com/gin-gonic/gin"
)

// RequestIDKey 上下文中存放请求 ID 的键名。
const RequestIDKey = "requestId"

// RequestID 请求 ID 中间件。
//
// 优先复用客户端传入的 X-Request-Id，否则生成新的，
// 并写入响应头与上下文，便于全链路日志追踪。
func RequestID() gin.HandlerFunc {
	return func(c *gin.Context) {
		rid := c.GetHeader("X-Request-Id")
		if rid == "" {
			rid = newRequestID()
		}

		c.Set(RequestIDKey, rid)
		c.Header("X-Request-Id", rid)
		c.Next()
	}
}

// Recovery panic 恢复中间件。
//
// 捕获 handler 中的 panic，返回 500 与统一响应结构，避免整个进程崩溃。
func Recovery() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if r := recover(); r != nil {
				log.Printf("[middleware] panic recovered: %v", r)
				c.AbortWithStatusJSON(http.StatusInternalServerError, gin.H{
					"code":    50000,
					"message": "服务器内部错误",
				})
			}
		}()

		c.Next()
	}
}

// requestCounter 请求 ID 自增计数器。
//
// 并发请求下会被多个 goroutine 同时访问，必须用原子操作。
var requestCounter atomic.Uint64

// newRequestID 生成带时间戳与自增序号的请求 ID。
func newRequestID() string {
	seq := requestCounter.Add(1)
	return strconv.FormatInt(time.Now().UnixNano(), 16) + "-" + strconv.FormatUint(seq, 16)
}
