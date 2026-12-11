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

var requestCounter atomic.Uint64

// newRequestID 生成带时间戳与自增序号的请求 ID。
func newRequestID() string {
	seq := requestCounter.Add(1)
	return strconv.FormatInt(time.Now().UnixNano(), 16) + "-" + strconv.FormatUint(seq, 16)
}
