package middleware

import (
	"os"
	"strings"
	"time"

	"aitoys/aitoysapi/manage/config"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

// CORS 跨域配置。
// CORS_ALLOWED_ORIGINS 逗号分隔白名单；未设置时仅允许本地开发地址，绝不放行任意来源。
func CORS() gin.HandlerFunc {
	maxAge := time.Duration(config.GetConfigManager().ServerConfig.CorsMaxAgeSeconds) * time.Second
	cfg := cors.Config{
		AllowMethods: []string{"GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"},
		AllowHeaders: []string{
			"Origin",
			"Content-Type",
			"Accept",
			"Authorization",
			"X-Request-Id",
		},
		ExposeHeaders: []string{
			"Content-Length",
			"X-Request-Id",
		},
		AllowCredentials: true,
		MaxAge:           maxAge,
	}

	if origins := parseOrigins(os.Getenv("CORS_ALLOWED_ORIGINS")); len(origins) > 0 {
		cfg.AllowOrigins = origins
	} else {
		cfg.AllowOriginFunc = func(origin string) bool {
			return strings.HasPrefix(origin, "http://localhost:") ||
				strings.HasPrefix(origin, "http://127.0.0.1:")
		}
	}

	return cors.New(cfg)
}

// parseOrigins 拆分逗号分隔的来源列表，忽略空项。
func parseOrigins(raw string) []string {
	var origins []string
	for _, part := range strings.Split(raw, ",") {
		if o := strings.TrimSpace(part); o != "" {
			origins = append(origins, o)
		}
	}
	return origins
}
