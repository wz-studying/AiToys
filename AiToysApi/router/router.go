package router

import (
	"aitoys/aitoysapi/handler"
	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/middleware"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// Dependencies 路由注册所需的全部依赖。
type Dependencies struct {
	User        *service.UserService
	Child       *service.ChildInfoService
	Device      *service.DeviceService
	Session     *service.ChatSessionService
	Message     *service.ChatMessageService
	ChatAI      *service.ChatAIService
	Task        *service.HabitTaskService
	Record      *service.HabitRecordService
	Points      *service.ChildPointsService
	Alert       *service.ChildAlertService
	Emotion     *service.EmotionService
	Achievement *service.AchievementService
	Feedback    *service.FeedbackService
	Wallet      *service.TokenWalletService

	// TaskRepo 任务仓储（周统计 handler 需要）。
	TaskRepo *repository.HabitTaskRepository

	// Phrase 激励语仓储（无 service 层，直接给 handler 用）。
	Phrase *repository.EncouragementPhraseRepository

	// Tokens 令牌管理器。为 nil 时不启用强制鉴权（仅测试场景）。
	Tokens *jwt.TokenManager
}

func (d *Dependencies) RegisterAll(api *gin.RouterGroup) {
	auth := d.authMiddleware()
	childOwner := func() gin.HandlerFunc { return handler.ChildOwner(d.Child) }
	taskOwner := func() gin.HandlerFunc { return handler.TaskOwner(d.Task, d.Child) }
	sessionOwner := func() gin.HandlerFunc { return handler.SessionOwner(d.Session, d.Child) }
	messageOwner := func() gin.HandlerFunc { return handler.MessageOwner(d.Message, d.Session, d.Child) }
	alertOwner := func() gin.HandlerFunc { return handler.AlertOwner(d.Alert, d.Child) }

	// ---------- 用户 ----------
	userHandler := handler.NewUserHandler(d.User)
	loginHandler := handler.NewUserHandlerWithTokens(d.User, d.Tokens)

	user := api.Group("/users")
	{
		user.POST("/register", userHandler.RegisterUser)
		user.POST("/login", loginHandler.Login)
		// 刷新令牌：用 refresh token 换新的 access token
		user.POST("/refresh", loginHandler.RefreshToken)

		secured := user.Group("")
		secured.Use(auth)
		{
			// 用户接口只允许操作本人账号；列表接口不下发
			secured.GET("/:id", userHandler.GetUser)
			secured.PUT("/:id", userHandler.UpdateUser)
			secured.PUT("/:id/status", userHandler.UpdateUserStatus)
			secured.PUT("/:id/password", userHandler.ChangePassword)
			secured.DELETE("/:id", userHandler.DeleteUser)
			// 登出：吊销当前令牌
			secured.POST("/logout", loginHandler.Logout)
		}
	}

	// ---------- 儿童 ----------
	child := api.Group("/children")
	child.Use(auth)
	{
		childHandler := handler.NewChildInfoHandler(d.Child)
		child.POST("", childHandler.CreateChild)
		child.GET("/:id", childOwner(), childHandler.GetChild)
		child.PUT("/:id", childHandler.UpdateChild)
		child.DELETE("/:id", childHandler.DeleteChild)
		child.GET("", childHandler.ListChildren)
		child.GET("/user/:id", childHandler.GetUserChildren)
		child.GET("/current/daily-stats", handler.NewDailyStatsHandler(d.Points, d.Emotion, d.Record).GetDailyStats)
		child.GET("/:id/weekly-stats", childOwner(), handler.NewWeeklyStatsHandler(d.Record, d.TaskRepo, d.Points).GetWeeklyStats)
	}

	// ---------- 设备 ----------
	device := api.Group("/devices")
	device.Use(auth)
	{
		deviceHandler := handler.NewDeviceHandler(d.Device)
		device.POST("/register", deviceHandler.RegisterDevice)
		device.GET("/:id", deviceHandler.GetDevice)
		device.GET("/sn/:sn", deviceHandler.GetDeviceBySN)
		device.PUT("/:id", deviceHandler.UpdateDevice)
		device.PUT("/:id/mode", deviceHandler.UpdateMode)
		device.PUT("/:id/vision", deviceHandler.UpdateVisionSettings)
		device.POST("/:id/battery", deviceHandler.UpdateBattery)
		device.POST("/:id/online-status", deviceHandler.UpdateOnlineStatus)
		device.POST("/:id/activity", deviceHandler.UpdateActivity)
		device.POST("/:id/bind", deviceHandler.BindDevice)
		device.POST("/:id/unbind", deviceHandler.UnbindDevice)
		device.DELETE("/:id", deviceHandler.DeleteDevice)
		device.GET("", deviceHandler.ListDevices)
		device.GET("/user/:id", deviceHandler.GetUserDevices)
	}

	// ---------- 会话 ----------
	session := api.Group("/sessions")
	session.Use(auth)
	{
		sessionHandler := handler.NewChatSessionHandler(d.Session)
		session.POST("", sessionHandler.CreateSession)
		session.GET("/:id", sessionOwner(), sessionHandler.GetSession)
		session.PUT("/:id", sessionOwner(), sessionHandler.UpdateSession)
		session.POST("/:id/end", sessionOwner(), sessionHandler.EndSession)
		session.DELETE("/:id", sessionOwner(), sessionHandler.DeleteSession)
		session.GET("", sessionHandler.ListSessions)
		session.GET("/child/:childId", childOwner(), sessionHandler.GetChildSessions)
	}

	// ---------- 消息 ----------
	message := api.Group("/messages")
	message.Use(auth)
	{
		messageHandler := handler.NewChatMessageHandler(d.Message, d.ChatAI)
		message.POST("", messageHandler.SendMessage)
		message.POST("/ai-reply", messageHandler.AIReply)
		message.POST("/batch", messageHandler.BatchSendMessages)
		message.GET("/:id", messageOwner(), messageHandler.GetMessage)
		message.PUT("/:id", messageOwner(), messageHandler.UpdateMessage)
		message.DELETE("/:id", messageOwner(), messageHandler.DeleteMessage)
		message.GET("/session/:sessionId", sessionOwner(), messageHandler.GetSessionMessages)
	}

	// ---------- 任务 ----------
	task := api.Group("/tasks")
	task.Use(auth)
	{
		taskHandler := handler.NewHabitTaskHandler(d.Task)
		task.POST("", taskHandler.CreateTask)
		task.GET("/:id", taskOwner(), taskHandler.GetTask)
		task.PUT("/:id", taskOwner(), taskHandler.UpdateTask)
		task.POST("/:id/pause", taskOwner(), taskHandler.PauseTask)
		task.POST("/:id/resume", taskOwner(), taskHandler.ResumeTask)
		task.DELETE("/:id", taskOwner(), taskHandler.DeleteTask)
		task.POST("/sort", taskHandler.SortTasks)
		task.GET("", taskHandler.ListTasks)
		task.GET("/child/:childId/active", childOwner(), taskHandler.GetActiveTasks)
	}

	// ---------- 习惯提醒 ----------
	habit := api.Group("/habit")
	habit.Use(auth)
	{
		habit.POST("/remind", handler.NewHabitTaskHandler(d.Task).SendReminder)
	}

	// ---------- 打卡 ----------
	record := api.Group("/records")
	record.Use(auth)
	{
		recordHandler := handler.NewHabitRecordHandler(d.Record, d.Task, d.Child)
		record.POST("/check-in", recordHandler.CheckIn)
		record.GET("/:id", recordHandler.GetRecord)
		record.PUT("/:id", recordHandler.UpdateRecord)
		record.DELETE("/:id", recordHandler.DeleteRecord)
		record.GET("/task/:taskId", taskOwner(), recordHandler.GetTaskRecords)
		record.GET("/today-summary", recordHandler.GetTodaySummary)
		record.GET("/calendar/:year/:month", recordHandler.GetMonthCalendar)
	}

	// ---------- 积分（商品列表公开，增减需鉴权） ----------
	pointsHandler := handler.NewChildPointsHandler(d.Points)
	points := api.Group("/points")
	{
		points.GET("/products", pointsHandler.GetProducts)

		secured := points.Group("")
		secured.Use(auth)
		{
			secured.POST("/add", pointsHandler.AddPoints)
			secured.POST("/use", pointsHandler.UsePoints)
		}
	}

	// 儿童维度的积分路由
	childPoints := api.Group("/children/:id/points")
	childPoints.Use(auth, childOwner())
	{
		childPoints.GET("", pointsHandler.GetPoints)
		childPoints.GET("/trend", pointsHandler.GetTrend)
		childPoints.GET("/transactions", pointsHandler.GetTransactions)
		childPoints.POST("/redeem", pointsHandler.Redeem)
	}

	// ---------- 预警 ----------
	alert := api.Group("/alerts")
	alert.Use(auth)
	{
		alertChildOwner := childOwner()
		alertHandler := handler.NewChildAlertHandler(d.Alert)
		alert.POST("", alertHandler.CreateAlert)
		alert.GET("/:id", alertOwner(), alertHandler.GetAlert)
		alert.PUT("/:id", alertOwner(), alertHandler.UpdateAlert)
		alert.POST("/:id/read", alertOwner(), alertHandler.MarkAsRead)
		alert.POST("/:id/handle", alertOwner(), alertHandler.MarkAsHandled)
		alert.DELETE("/:id", alertOwner(), alertHandler.DeleteAlert)
		alert.GET("", alertHandler.ListAlerts)
		alert.GET("/child/:childId", alertChildOwner, alertHandler.GetChildAlerts)
		alert.GET("/child/:childId/unread", alertChildOwner, alertHandler.GetUnreadAlerts)
		alert.GET("/child/:childId/unread/count", alertChildOwner, alertHandler.CountUnreadAlerts)
	}

	// ---------- 情绪日记 ----------
	emotionHandler := handler.NewEmotionHandler(d.Emotion)
	emotion := api.Group("/emotions")
	emotion.Use(auth)
	{
		emotion.POST("", emotionHandler.RecordEmotion)
		emotion.POST("/:id/viewed", emotionHandler.MarkEmotionViewed)
	}

	childEmotion := api.Group("/children/:id/emotions")
	childEmotion.Use(auth, childOwner())
	{
		childEmotion.GET("/today", emotionHandler.GetTodayEmotion)
		childEmotion.GET("/latest", emotionHandler.GetLatestEmotion)
		childEmotion.GET("/history", emotionHandler.GetEmotionHistory)
		childEmotion.GET("/alerts", emotionHandler.GetUnviewedAlerts)
	}

	// ---------- 成就 ----------
	achievement := api.Group("/achievements")
	achievement.Use(auth)
	{
		achievementHandler := handler.NewAchievementHandler(d.Achievement)
		achievementChildOwner := childOwner()
		achievement.GET("", achievementHandler.GetAllAchievements)
		achievement.GET("/child/:childId", achievementChildOwner, achievementHandler.GetChildAchievements)
		achievement.GET("/child/:childId/unviewed", achievementChildOwner, achievementHandler.GetUnviewedAchievements)
		achievement.POST("/:id/viewed", achievementHandler.MarkViewed)
		achievement.GET("/child/:childId/unviewed/count", achievementChildOwner, achievementHandler.CountUnviewed)
	}

	// ---------- 激励语（公开） ----------
	api.GET("/encouragement-phrases/random", handler.NewEncouragementPhraseHandler(d.Phrase).GetRandomPhrase)

	// ---------- 日出日落（公开） ----------
	api.GET("/sunrise-sunset", handler.NewSunriseSunsetHandler().GetSunriseSunset)

	// ---------- 反馈 ----------
	feedback := api.Group("/feedback")
	feedback.Use(auth)
	{
		feedback.POST("", handler.NewFeedbackHandler(d.Feedback).Submit)
	}

	// ---------- Token 钱包 / 充值 ----------
	walletHandler := handler.NewTokenWalletHandler(d.Wallet)
	token := api.Group("/token")
	token.Use(auth)
	{
		token.GET("/packages", walletHandler.ListPackages)
		token.GET("/balance", walletHandler.GetBalance)
		token.POST("/orders", walletHandler.CreateOrder)
		token.GET("/orders", walletHandler.ListOrders)
		token.POST("/orders/:orderNo/confirm", walletHandler.ConfirmOrder)
		token.POST("/spend", walletHandler.Spend)
	}

	// ---------- 同步（设备端实时通道，公开） ----------
	syncHandler := handler.NewSyncHandler(d.Tokens)
	api.GET("/sync", syncHandler.ServeWs)
	api.GET("/sync/poll", syncHandler.ServeWsHTTP)
}

// RegisterHealth 注册健康检查端点。
func RegisterHealth(r *gin.Engine) {
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})
}

func (d *Dependencies) authMiddleware() gin.HandlerFunc {
	// Tokens 为 nil 时 RequireAuth 直接拒绝请求，绝不降级为放行
	return middleware.RequireAuth(d.Tokens)
}
