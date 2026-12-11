package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"strconv"
	"time"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/manage/database/postgres"
	"aitoys/aitoysapi/middleware"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/router"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// jwtSecret 从环境变量读取 JWT 签名密钥。
//
// 未配置时返回空字符串 —— 此时不启用强制鉴权，且登录接口不签发令牌。
// 生产环境必须通过 JWT_SECRET 环境变量注入足够强度的随机密钥。
func jwtSecret() string {
	return os.Getenv("JWT_SECRET")
}

// jwtTTL 从环境变量读取访问令牌有效期（秒），默认 24 小时。
func jwtTTL() time.Duration {
	raw := os.Getenv("JWT_TTL_SECONDS")
	if raw == "" {
		return jwt.DefaultTTL
	}
	secs, err := strconv.Atoi(raw)
	if err != nil || secs <= 0 {
		return jwt.DefaultTTL
	}
	return time.Duration(secs) * time.Second
}

// jwtRefreshTTL 从环境变量读取刷新令牌有效期（秒），默认 30 天。
func jwtRefreshTTL() time.Duration {
	raw := os.Getenv("JWT_REFRESH_TTL_SECONDS")
	if raw == "" {
		return jwt.DefaultRefreshTTL
	}
	secs, err := strconv.Atoi(raw)
	if err != nil || secs <= 0 {
		return jwt.DefaultRefreshTTL
	}
	return time.Duration(secs) * time.Second
}

// 限流阈值（可通过环境变量覆盖）。
const (
	defaultRateLimitRPS   = 100
	defaultRateLimitBurst = 200
)

// rateLimitRPS 从环境变量读取每秒允许请求数。
func rateLimitRPS() float64 {
	raw := os.Getenv("RATE_LIMIT_RPS")
	if raw == "" {
		return defaultRateLimitRPS
	}
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil || v <= 0 {
		return defaultRateLimitRPS
	}
	return v
}

// rateLimitBurst 从环境变量读取突发请求数。
func rateLimitBurst() int {
	raw := os.Getenv("RATE_LIMIT_BURST")
	if raw == "" {
		return defaultRateLimitBurst
	}
	v, err := strconv.Atoi(raw)
	if err != nil || v <= 0 {
		return defaultRateLimitBurst
	}
	return v
}

func main() {
	gin.SetMode(gin.DebugMode)
	r := gin.Default()

	// 中间件：请求 ID、panic 恢复、跨域、限流、操作人身份
	r.Use(middleware.RequestID())
	r.Use(middleware.Recovery())
	r.Use(middleware.CORS())
	r.Use(middleware.NewRateLimiter(rateLimitRPS(), rateLimitBurst()).Middleware())
	r.Use(middleware.OperatorIdentity())

	// 初始化数据库
	pgMgr := postgres.GetPostgresManager()
	if err := pgMgr.Init(); err != nil {
		log.Fatalf("数据库初始化失败: %v", err)
	}
	defer pgMgr.Close()

	// 验证数据库连接
	if err := pgMgr.Ping(); err != nil {
		log.Fatalf("数据库连接失败: %v", err)
	}

	db := pgMgr.GetDB()

	// 初始化所有仓储
	userRepo := repository.NewUserRepository(db)
	childRepo := repository.NewChildInfoRepository(db)
	deviceRepo := repository.NewDeviceRepository(db)
	sessionRepo := repository.NewChatSessionRepository(db)
	messageRepo := repository.NewChatMessageRepository(db)
	taskRepo := repository.NewHabitTaskRepository(db)
	recordRepo := repository.NewHabitRecordRepository(db)
	pointsRepo := repository.NewChildPointsRepository(db)
	pointsTransRepo := repository.NewPointsTransactionRepository(db)
	alertRepo := repository.NewChildAlertRepository(db)
	emotionRepo := repository.NewEmotionLogRepository(db)
	achievementRepo := repository.NewAchievementRepository(db)
	userAchRepo := repository.NewUserAchievementRepository(db)
	phraseRepo := repository.NewEncouragementPhraseRepository(db)
	feedbackRepo := repository.NewFeedbackRepository(db)

	ctx := context.Background()

	// 初始化所有服务
	userSvc := service.NewUserService(userRepo)
	childSvc := service.NewChildInfoService(childRepo, pointsRepo)
	deviceSvc := service.NewDeviceService(deviceRepo)
	sessionSvc := service.NewChatSessionService(sessionRepo)
	messageSvc := service.NewChatMessageService(messageRepo)
	taskSvc := service.NewHabitTaskService(taskRepo)
	recordSvc := service.NewHabitRecordService(recordRepo, taskRepo, pointsRepo, pointsTransRepo)
	pointsSvc := service.NewChildPointsService(pointsRepo, pointsTransRepo)
	alertSvc := service.NewChildAlertService(alertRepo)
	emotionSvc := service.NewEmotionService(emotionRepo, phraseRepo, alertRepo)
	achievementSvc := service.NewAchievementService(achievementRepo, userAchRepo)
	feedbackSvc := service.NewFeedbackService(feedbackRepo)

	// 尝试创建演示用户（如果不存在）
	_, _ = userSvc.Register(ctx, &service.UserRegisterReq{
		Username: "admin",
		Password: "admin123",
		Nickname: strPtr("管理员"),
		Phone:    strPtr("13800138000"),
	})

	// 注册路由（统一由 router 包提供，全项目唯一路由表）
	api := r.Group("/api/v1")

	// 令牌管理器：配置了 JWT_SECRET 才启用强制鉴权与令牌签发
	var tokenMgr *jwt.TokenManager
	if secret := jwtSecret(); secret != "" {
		tokenMgr = jwt.NewTokenManagerWithRefresh(secret, jwtTTL(), jwtRefreshTTL())

		// 绑定吊销器（黑名单）：登出 / 刷新后旧令牌立即失效
		revoker := jwt.NewRevoker()
		tokenMgr.SetRevoker(revoker)

		// 定期清理已过期的黑名单条目，避免内存无限增长
		go func() {
			ticker := time.NewTicker(10 * time.Minute)
			defer ticker.Stop()
			for range ticker.C {
				revoker.Cleanup()
			}
		}()
	} else {
		log.Println("[警告] 未配置 JWT_SECRET 环境变量，强制鉴权已禁用（仅限本地调试）")
	}

	deps := &router.Dependencies{
		User:        userSvc,
		Child:       childSvc,
		Device:      deviceSvc,
		Session:     sessionSvc,
		Message:     messageSvc,
		Task:        taskSvc,
		Record:      recordSvc,
		Points:      pointsSvc,
		Alert:       alertSvc,
		Emotion:     emotionSvc,
		Achievement: achievementSvc,
		Feedback:    feedbackSvc,
		TaskRepo:    taskRepo,
		Phrase:      phraseRepo,
		Tokens:      tokenMgr,
	}
	deps.RegisterAll(api)

	// 健康检查
	router.RegisterHealth(r)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}

	// 健康检查端点返回 200
	_ = http.StatusOK
}

func strPtr(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}
