// Package middleware 提供 HTTP 中间件。
//
// 这些中间件全部在生产链路（main.go）中挂载，因此可以被单元测试直接覆盖。
package middleware

import (
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

// CORS 跨域中间件。
//
// 基于成熟依赖 github.com/gin-contrib/cors（Gin 生态标准 CORS 实现），
// 正确处理预检请求（OPTIONS → 204）、Vary 头与 Allow-* 系列响应头。
//
// 当前策略为全开放（AllowAllOrigins），适用于内网/移动端客户端场景；
// 若未来需要浏览器端跨域访问，应改为 AllowOrigins 白名单。
func CORS() gin.HandlerFunc {
	return cors.New(cors.Config{
		AllowAllOrigins: true,
		AllowMethods:    []string{"GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"},
		AllowHeaders: []string{
			"Origin",
			"Content-Type",
			"Accept",
			"Authorization",
			"X-User-Id",
			"X-Request-Id",
		},
		ExposeHeaders: []string{
			"Content-Length",
			"X-Request-Id",
		},
		AllowCredentials: false,
		MaxAge:           12 * time.Hour,
	})
}
