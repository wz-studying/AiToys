package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"syscall"
	"time"

	"aitoys/aitoysapi/hub"
	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/jobs"
	"aitoys/aitoysapi/manage/cache/redis"
	"aitoys/aitoysapi/manage/config"
	"aitoys/aitoysapi/manage/database/migrate"
	"aitoys/aitoysapi/manage/database/postgres"
	"aitoys/aitoysapi/middleware"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/router"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// jwtSecret 从环境变量读取 JWT 签名密钥。
// 缺失或过短直接拒绝启动，不允许降级为无鉴权。
func jwtSecret() (string, error) {
	secret := os.Getenv("JWT_SECRET")
	if len(secret) < minJWTSecretLen {
		return "", errors.New("JWT_SECRET 未配置或长度不足 32 位")
	}
	return secret, nil
}

// minJWTSecretLen HMAC-SHA256 签名密钥的最小长度。
const minJWTSecretLen = 32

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

const (
	statsAggregateInterval = time.Hour
	retentionCleanInterval = time.Hour
)

// httpServerTimeouts HTTP 服务超时配置，防止慢连接耗尽资源。
const (
	httpReadTimeout     = 15 * time.Second
	httpWriteTimeout    = 30 * time.Second
	httpIdleTimeout     = 60 * time.Second
	httpShutdownTimeout = 10 * time.Second
)

func main() {
	secret, err := jwtSecret()
	if err != nil {
		log.Fatalf("启动失败: %v", err)
	}

	// GIN_MODE 由环境变量控制（debug / release / test），默认 release。
	if os.Getenv("GIN_MODE") == "" {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.Default()

	// Redis 是必需依赖：连接失败（重试 3 次）即终止启动
	redisMgr := redis.GetManager()
	redisCfg := config.GetConfigManager().RedisConfig
	redisMgr.SetConfig(redis.Config{
		Addr:     redisCfg.Addr(),
		Password: redisCfg.Password,
		DB:       redisCfg.DB,
		PoolSize: redisCfg.PoolSize,
	})
	if err := redisMgr.Init(); err != nil {
		log.Fatalf("Redis 初始化失败: %v", err)
	}
	defer redisMgr.Close()
	redisClient := redisMgr.MustClient()

	// 中间件：请求 ID、panic 恢复、跨域、限流、操作人身份
	r.Use(middleware.RequestID())
	r.Use(middleware.Recovery())
	r.Use(middleware.CORS())
	r.Use(middleware.NewRedisRateLimiter(redisClient, rateLimitRPS(), rateLimitBurst()).Middleware())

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

	// 启动前应用迁移，保证表结构与代码一致
	if sqlDB, err := pgMgr.GetDB().DB(); err != nil {
		log.Fatalf("获取数据库连接失败: %v", err)
	} else if err := migrate.Up(sqlDB); err != nil {
		log.Fatalf("数据库迁移失败: %v", err)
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
	walletRepo := repository.NewTokenWalletRepository(db)

	// 初始化所有服务
	userSvc := service.NewUserService(userRepo)
	childSvc := service.NewChildInfoService(childRepo, pointsRepo)
	deviceSvc := service.NewDeviceService(deviceRepo)
	sessionSvc := service.NewChatSessionService(sessionRepo, deviceRepo)
	messageSvc := service.NewChatMessageService(messageRepo)
	taskSvc := service.NewHabitTaskService(taskRepo)
	recordSvc := service.NewHabitRecordService(db, recordRepo, taskRepo, pointsRepo, pointsTransRepo)
	pointsSvc := service.NewChildPointsService(db, pointsRepo, pointsTransRepo)
	chatAISvc := service.NewChatAIService(messageRepo, sessionSvc, childSvc, pointsSvc, taskSvc)
	alertSvc := service.NewChildAlertService(alertRepo)
	emotionSvc := service.NewEmotionService(emotionRepo, phraseRepo, alertRepo)
	achievementSvc := service.NewAchievementService(achievementRepo, userAchRepo)
	feedbackSvc := service.NewFeedbackService(feedbackRepo)
	walletSvc := service.NewTokenWalletService(db, walletRepo)

	// 注册路由（统一由 router 包提供，全项目唯一路由表）
	api := r.Group("/api/v1")

	tokenMgr := jwt.NewTokenManagerWithRefresh(secret, jwtTTL(), jwtRefreshTTL())

	jobCtx, stopJobs := context.WithCancel(context.Background())
	defer stopJobs()

	revoker := jwt.NewSharedRevoker(jwt.NewRedisRevokeStore(redisClient))
	tokenMgr.SetRevoker(revoker)

	hubBus := hub.NewRedisBus(redisClient)
	hub.GetHub().SetBus(hubBus)
	go hubBus.Subscribe(jobCtx, func(userID int64, eventType hub.EventType, payload map[string]interface{}) {
		hub.GetHub().DeliverLocal(userID, eventType, payload)
	})

	go func() {
		ticker := time.NewTicker(10 * time.Minute)
		defer ticker.Stop()
		for {
			select {
			case <-jobCtx.Done():
				return
			case <-ticker.C:
				revoker.Cleanup()
			}
		}
	}()

	go jobs.NewDailyStatsAggregator(db, statsAggregateInterval).Run(jobCtx)
	go jobs.NewDataRetentionCleaner(db, retentionCleanInterval).Run(jobCtx)

	deps := &router.Dependencies{
		User:        userSvc,
		Child:       childSvc,
		Device:      deviceSvc,
		Session:     sessionSvc,
		Message:     messageSvc,
		ChatAI:      chatAISvc,
		Task:        taskSvc,
		Record:      recordSvc,
		Points:      pointsSvc,
		Alert:       alertSvc,
		Emotion:     emotionSvc,
		Achievement: achievementSvc,
		Feedback:    feedbackSvc,
		Wallet:      walletSvc,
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

	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      r,
		ReadTimeout:  httpReadTimeout,
		WriteTimeout: httpWriteTimeout,
		IdleTimeout:  httpIdleTimeout,
	}

	go func() {
		log.Printf("Server starting on port %s", port)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("Failed to start server: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("正在关闭服务...")

	ctx, cancel := context.WithTimeout(context.Background(), httpShutdownTimeout)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("服务关闭失败: %v", err)
	}
	log.Println("服务已退出")
}
