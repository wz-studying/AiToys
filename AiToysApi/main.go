package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"strconv"
	"time"

	"aitoys/aitoysapi/handler"
	"aitoys/aitoysapi/manage/database/postgres"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

func main() {
	gin.SetMode(gin.DebugMode)
	r := gin.Default()

	// CORS 中间件
	r.Use(func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type, Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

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

	// 注册路由
	api := r.Group("/api/v1")

	// 用户路由
	userHandler := handler.NewUserHandler(userSvc)
	api.POST("/users/register", func(c *gin.Context) {
		var req struct {
			Username string `json:"username" binding:"required"`
			Password string `json:"password" binding:"required"`
			Nickname string `json:"nickname"`
			Phone    string `json:"phone"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, gin.H{"code": 40001, "message": "参数错误"})
			return
		}

		user, err := userSvc.Register(c.Request.Context(), &service.UserRegisterReq{
			Username: req.Username,
			Password: req.Password,
			Nickname: strPtr(req.Nickname),
			Phone:    strPtr(req.Phone),
		})
		if err != nil {
			c.JSON(http.StatusOK, gin.H{"code": 50001, "message": err.Error()})
			return
		}

		c.JSON(http.StatusOK, gin.H{
			"code":    0,
			"message": "success",
			"data": gin.H{
				"id":       user.ID,
				"username": user.Username,
				"nickname": user.Nickname,
				"phone":    user.Phone,
			},
		})
	})

	api.POST("/users/login", func(c *gin.Context) {
		var req struct {
			Username string `json:"username" binding:"required"`
			Password string `json:"password" binding:"required"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			c.JSON(http.StatusOK, gin.H{"code": 40001, "message": "参数错误"})
			return
		}

		loginUser, err := userSvc.Login(c.Request.Context(), req.Username, req.Password)
		if err != nil {
			c.JSON(http.StatusOK, gin.H{"code": 50002, "message": "用户名或密码错误"})
			return
		}

		token := "token_" + strconv.FormatInt(loginUser.ID, 10) + "_" + strconv.FormatInt(time.Now().Unix(), 10)
		c.JSON(http.StatusOK, gin.H{
			"code":    0,
			"message": "success",
			"data": gin.H{
				"token": token,
				"user": gin.H{
					"id":       loginUser.ID,
					"username": loginUser.Username,
					"nickname": loginUser.Nickname,
					"phone":    loginUser.Phone,
				},
			},
		})
	})

	api.GET("/users/:id", userHandler.GetUser)
	api.PUT("/users/:id", userHandler.UpdateUser)
	api.PUT("/users/:id/status", userHandler.UpdateUserStatus)
	api.PUT("/users/:id/password", userHandler.ChangePassword)
	api.DELETE("/users/:id", userHandler.DeleteUser)
	api.GET("/users", userHandler.ListUsers)

	// 儿童路由
	childHandler := handler.NewChildInfoHandler(childSvc)
	api.POST("/children", childHandler.CreateChild)
	api.GET("/children/:id", childHandler.GetChild)
	api.PUT("/children/:id", childHandler.UpdateChild)
	api.DELETE("/children/:id", childHandler.DeleteChild)
	api.GET("/children", childHandler.ListChildren)
	api.GET("/children/user/:id", childHandler.GetUserChildren)
	api.GET("/children/current/daily-stats", func(c *gin.Context) {
		dailyStatsHandler := handler.NewDailyStatsHandler(pointsSvc, emotionSvc, recordSvc)
		dailyStatsHandler.GetDailyStats(c)
	})
	api.GET("/children/:id/weekly-stats", func(c *gin.Context) {
		weeklyStatsHandler := handler.NewWeeklyStatsHandler(recordSvc, taskRepo, pointsSvc)
		weeklyStatsHandler.GetWeeklyStats(c)
	})

	// 激励语路由
	phraseHandler := handler.NewEncouragementPhraseHandler(phraseRepo)
	api.GET("/encouragement-phrases/random", phraseHandler.GetRandomPhrase)

	// 情绪路由
	emotionHandler := handler.NewEmotionHandler(emotionSvc)
	api.POST("/emotions", emotionHandler.RecordEmotion)
	api.GET("/children/:id/emotions/today", emotionHandler.GetTodayEmotion)
	api.GET("/children/:id/emotions/latest", emotionHandler.GetLatestEmotion)
	api.GET("/children/:id/emotions", emotionHandler.GetEmotionHistory)
	api.POST("/emotions/:id/viewed", emotionHandler.MarkEmotionViewed)
	api.GET("/children/:id/emotions/alerts", emotionHandler.GetUnviewedAlerts)

	// 反馈路由
	feedbackHandler := handler.NewFeedbackHandler(feedbackSvc)
	api.POST("/feedback", feedbackHandler.Submit)

	// 设备路由
	deviceHandler := handler.NewDeviceHandler(deviceSvc)
	api.POST("/devices/register", deviceHandler.RegisterDevice)
	api.GET("/devices/:id", deviceHandler.GetDevice)
	api.GET("/devices/sn/:sn", deviceHandler.GetDeviceBySN)
	api.PUT("/devices/:id", deviceHandler.UpdateDevice)
	api.POST("/devices/:id/battery", deviceHandler.UpdateBattery)
	api.POST("/devices/:id/online-status", deviceHandler.UpdateOnlineStatus)
	api.POST("/devices/:id/activity", deviceHandler.UpdateActivity)
	api.POST("/devices/:id/bind", deviceHandler.BindDevice)
	api.POST("/devices/:id/unbind", deviceHandler.UnbindDevice)
	api.DELETE("/devices/:id", deviceHandler.DeleteDevice)
	api.GET("/devices", deviceHandler.ListDevices)
	api.GET("/devices/user/:id", deviceHandler.GetUserDevices)

	// 会话路由
	sessionHandler := handler.NewChatSessionHandler(sessionSvc)
	api.POST("/sessions", sessionHandler.CreateSession)
	api.GET("/sessions/:id", sessionHandler.GetSession)
	api.PUT("/sessions/:id", sessionHandler.UpdateSession)
	api.POST("/sessions/:id/end", sessionHandler.EndSession)
	api.DELETE("/sessions/:id", sessionHandler.DeleteSession)
	api.GET("/sessions", sessionHandler.ListSessions)
	api.GET("/sessions/child/:childId", sessionHandler.GetChildSessions)

	// 同步路由（WebSocket 实时推送 + HTTP 长轮询降级）
	syncHandler := handler.NewSyncHandler()
	api.GET("/sync", syncHandler.ServeWs)
	api.GET("/sync/poll", syncHandler.ServeWsHTTP)

	// 消息路由
	messageHandler := handler.NewChatMessageHandler(messageSvc)
	api.POST("/messages", messageHandler.SendMessage)
	api.POST("/messages/batch", messageHandler.BatchSendMessages)
	api.GET("/messages/:id", messageHandler.GetMessage)
	api.PUT("/messages/:id", messageHandler.UpdateMessage)
	api.DELETE("/messages/:id", messageHandler.DeleteMessage)
	api.GET("/messages/session/:sessionId", messageHandler.GetSessionMessages)

	// 任务路由
	taskHandler := handler.NewHabitTaskHandler(taskSvc)
	api.POST("/tasks", taskHandler.CreateTask)
	api.GET("/tasks/:id", taskHandler.GetTask)
	api.PUT("/tasks/:id", taskHandler.UpdateTask)
	api.POST("/tasks/:id/pause", taskHandler.PauseTask)
	api.POST("/tasks/:id/resume", taskHandler.ResumeTask)
	api.DELETE("/tasks/:id", taskHandler.DeleteTask)
	api.POST("/tasks/sort", taskHandler.SortTasks)
	api.GET("/tasks", taskHandler.ListTasks)
	api.GET("/tasks/child/:childId/active", taskHandler.GetActiveTasks)

	// 习惯提醒路由
	api.POST("/habit/remind", taskHandler.SendReminder)

	// 打卡路由
	recordHandler := handler.NewHabitRecordHandler(recordSvc)
	api.POST("/records/check-in", recordHandler.CheckIn)
	api.GET("/records/:id", recordHandler.GetRecord)
	api.PUT("/records/:id", recordHandler.UpdateRecord)
	api.DELETE("/records/:id", recordHandler.DeleteRecord)
	api.GET("/records/task/:taskId", recordHandler.GetTaskRecords)
	api.GET("/records/today-summary", recordHandler.GetTodaySummary)
	api.GET("/records/calendar/:year/:month", recordHandler.GetMonthCalendar)

	// 积分路由（注意：Gin 要求统一参数名，所有 childId → id）
	pointsHandler := handler.NewChildPointsHandler(pointsSvc)
	// 积分总览 GET /api/v1/children/:id/points
	api.GET("/children/:id/points", pointsHandler.GetPoints)
	// 积分趋势 GET /api/v1/children/:id/points/trend
	api.GET("/children/:id/points/trend", pointsHandler.GetTrend)
	// 积分流水 GET /api/v1/children/:id/points/transactions
	api.GET("/children/:id/points/transactions", pointsHandler.GetTransactions)
	// 商品兑换 POST /api/v1/children/:id/points/redeem
	api.POST("/children/:id/points/redeem", pointsHandler.Redeem)
	// 商品列表 GET /api/v1/points/products
	api.GET("/points/products", pointsHandler.GetProducts)
	// 保留旧路由（积分加减，由后端管理员操作）
	api.POST("/points/add", pointsHandler.AddPoints)
	api.POST("/points/use", pointsHandler.UsePoints)

	// 预警路由
	alertHandler := handler.NewChildAlertHandler(alertSvc)
	api.POST("/alerts", alertHandler.CreateAlert)
	api.GET("/alerts/:id", alertHandler.GetAlert)
	api.PUT("/alerts/:id", alertHandler.UpdateAlert)
	api.POST("/alerts/:id/read", alertHandler.MarkAsRead)
	api.POST("/alerts/:id/handle", alertHandler.MarkAsHandled)
	api.DELETE("/alerts/:id", alertHandler.DeleteAlert)
	api.GET("/alerts", alertHandler.ListAlerts)
	api.GET("/alerts/child/:childId", alertHandler.GetChildAlerts)
	api.GET("/alerts/child/:childId/unread", alertHandler.GetUnreadAlerts)
	api.GET("/alerts/child/:childId/unread/count", alertHandler.CountUnreadAlerts)

	// 成就路由
	achievementHandler := handler.NewAchievementHandler(achievementSvc)
	api.GET("/achievements", achievementHandler.GetAllAchievements)
	api.GET("/achievements/child/:childId", achievementHandler.GetChildAchievements)
	api.GET("/achievements/child/:childId/unviewed", achievementHandler.GetUnviewedAchievements)
	api.POST("/achievements/:id/viewed", achievementHandler.MarkViewed)
	api.GET("/achievements/child/:childId/unviewed/count", achievementHandler.CountUnviewed)

	// 日出日落路由（代理第三方接口）
	sunriseSunsetHandler := handler.NewSunriseSunsetHandler()
	api.GET("/sunrise-sunset", sunriseSunsetHandler.GetSunriseSunset)

	// 健康检查
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok"})
	})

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
