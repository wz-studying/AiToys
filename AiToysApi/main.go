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

// jwtTTL 返回访问令牌有效期，未配置时用默认值。
func jwtTTL() time.Duration {
	cfg := config.GetConfigManager().JWTConfig
	if cfg == nil || cfg.AccessTTLSeconds <= 0 {
		return jwt.DefaultTTL
	}
	return time.Duration(cfg.AccessTTLSeconds) * time.Second
}

// jwtRefreshTTL 返回刷新令牌有效期，未配置时用默认值。
func jwtRefreshTTL() time.Duration {
	cfg := config.GetConfigManager().JWTConfig
	if cfg == nil || cfg.RefreshTTLSeconds <= 0 {
		return jwt.DefaultRefreshTTL
	}
	return time.Duration(cfg.RefreshTTLSeconds) * time.Second
}

// rateLimitRPS 读取每秒允许请求数。
func rateLimitRPS() float64 {
	return config.GetConfigManager().ServerConfig.RateLimitRPS
}

// rateLimitBurst 读取突发请求数。
func rateLimitBurst() int {
	return config.GetConfigManager().ServerConfig.RateLimitBurst
}

// httpServerTimeouts 由配置换算为 HTTP 超时。
func httpServerTimeouts() (read, write, idle, shutdown time.Duration) {
	s := config.GetConfigManager().ServerConfig
	return time.Duration(s.ReadTimeoutSeconds) * time.Second,
		time.Duration(s.WriteTimeoutSeconds) * time.Second,
		time.Duration(s.IdleTimeoutSeconds) * time.Second,
		time.Duration(s.ShutdownTimeoutSeconds) * time.Second
}

func main() {
	if err := config.GetConfigManager().Load(); err != nil {
		log.Fatalf("配置加载失败: %v", err)
	}
	secret := config.GetConfigManager().JWTConfig.Secret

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
		interval := time.Duration(config.GetConfigManager().ServerConfig.RevocationCleanIntervalSeconds) * time.Second
		ticker := time.NewTicker(interval)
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

	serverCfg := config.GetConfigManager().ServerConfig
	go jobs.NewDailyStatsAggregator(db, time.Duration(serverCfg.StatsAggregateIntervalSeconds)*time.Second).Run(jobCtx)
	go jobs.NewDataRetentionCleaner(db, time.Duration(serverCfg.RetentionCleanIntervalSeconds)*time.Second).Run(jobCtx)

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

	port := strconv.Itoa(config.GetConfigManager().AppConfig.Port)

	readTimeout, writeTimeout, idleTimeout, shutdownTimeout := httpServerTimeouts()
	srv := &http.Server{
		Addr:         ":" + port,
		Handler:      r,
		ReadTimeout:  readTimeout,
		WriteTimeout: writeTimeout,
		IdleTimeout:  idleTimeout,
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

	ctx, cancel := context.WithTimeout(context.Background(), shutdownTimeout)
	defer cancel()
	if err := srv.Shutdown(ctx); err != nil {
		log.Printf("服务关闭失败: %v", err)
	}
	log.Println("服务已退出")
}
