package middleware_test

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
)

// benchEngine 构建一个只含单个基准路由的引擎。
func benchEngine(b *testing.B, mw ...gin.HandlerFunc) *gin.Engine {
	b.Helper()
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.Use(mw...)
	engine.GET("/ping", func(c *gin.Context) { c.String(http.StatusOK, "pong") })
	return engine
}

// BenchmarkCORSMiddleware 基准测试：CORS 中间件开销。
func BenchmarkCORSMiddleware(b *testing.B) {
	engine := benchEngine(b, middleware.CORS())

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		req := httptest.NewRequest(http.MethodGet, "/ping", nil)
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, req)
	}
}

// BenchmarkOperatorIdentityMiddleware 基准测试：操作人身份中间件开销（带 Bearer 头）。
func BenchmarkOperatorIdentityMiddleware(b *testing.B) {
	tm := jwt.NewTokenManager("bench-secret-0123456789abcdef0123", time.Hour)
	token, err := tm.Generate(1001)
	if err != nil {
		b.Fatal(err)
	}
	engine := benchEngine(b, middleware.RequireAuth(tm))

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		req := httptest.NewRequest(http.MethodGet, "/ping", nil)
		req.Header.Set("Authorization", "Bearer "+token)
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, req)
	}
}

// BenchmarkRequestIDMiddleware 基准测试：请求 ID 中间件开销。
func BenchmarkRequestIDMiddleware(b *testing.B) {
	engine := benchEngine(b, middleware.RequestID())

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		req := httptest.NewRequest(http.MethodGet, "/ping", nil)
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, req)
	}
}

// BenchmarkRecoveryMiddleware 基准测试：panic 恢复中间件开销（无 panic 路径）。
func BenchmarkRecoveryMiddleware(b *testing.B) {
	engine := benchEngine(b, middleware.Recovery())

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		req := httptest.NewRequest(http.MethodGet, "/ping", nil)
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, req)
	}
}

// BenchmarkFullMiddlewareChain 基准测试：完整中间件链路开销。
func BenchmarkFullMiddlewareChain(b *testing.B) {
	tm := jwt.NewTokenManager("bench-secret-0123456789abcdef0123", time.Hour)
	token, err := tm.Generate(1001)
	if err != nil {
		b.Fatal(err)
	}
	engine := benchEngine(b,
		middleware.RequestID(),
		middleware.Recovery(),
		middleware.CORS(),
		middleware.RequireAuth(tm),
	)

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		req := httptest.NewRequest(http.MethodGet, "/ping", nil)
		req.Header.Set("Authorization", "Bearer "+token)
		rec := httptest.NewRecorder()
		engine.ServeHTTP(rec, req)
	}
}
