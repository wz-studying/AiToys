// Package router 集中注册 AiToysApi 的全部 HTTP 路由。
//
// 设计目标：
//   - 全项目**唯一**的路由表。历史上 main.go 内联版、router/router.go、
//     handler/router.go、internal/testutil 四处各有一份，路径形态互相冲突
//     （如 /points/child/:childId vs /children/:childId/points），极易不同步。
//   - 通过 Dependencies 注入依赖，main.go 与测试使用同一套注册逻辑，
//     保证接口测试覆盖的就是生产路由。
//   - 敏感路由通过 RequireAuth 强制鉴权；公开路由显式列出。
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
	Task        *service.HabitTaskService
	Record      *service.HabitRecordService
	Points      *service.ChildPointsService
	Alert       *service.ChildAlertService
	Emotion     *service.EmotionService
	Achievement *service.AchievementService
	Feedback    *service.FeedbackService

	// TaskRepo 任务仓储（周统计 handler 需要）。
	TaskRepo *repository.HabitTaskRepository

	// Phrase 激励语仓储（无 service 层，直接给 handler 用）。
	Phrase *repository.EncouragementPhraseRepository

	// Tokens 令牌管理器。为 nil 时不启用强制鉴权（仅测试场景）。
	Tokens *jwt.TokenManager
}

// RegisterAll 注册全部 API 路由到指定分组。
//
// 公开路由（不鉴权）：
//   - POST /users/register、POST /users/login
//   - GET  /points/products、GET /encouragement-phrases/random、GET /sunrise-sunset
//   - GET  /sync、GET /sync/poll（设备端实时通道）
//
// 其余全部路由要求携带有效 Bearer 令牌。
func (d *Dependencies) RegisterAll(api *gin.RouterGroup) {
	auth := d.authMiddleware()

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
			secured.GET("/:id", userHandler.GetUser)
			secured.PUT("/:id", userHandler.UpdateUser)
			secured.PUT("/:id/status", userHandler.UpdateUserStatus)
			secured.PUT("/:id/password", userHandler.ChangePassword)
			secured.DELETE("/:id", userHandler.DeleteUser)
			secured.GET("", userHandler.ListUsers)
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
		child.GET("/:id", childHandler.GetChild)
		child.PUT("/:id", childHandler.UpdateChild)
		child.DELETE("/:id", childHandler.DeleteChild)
		child.GET("", childHandler.ListChildren)
		child.GET("/user/:id", childHandler.GetUserChildren)
		child.GET("/current/daily-stats", handler.NewDailyStatsHandler(d.Points, d.Emotion, d.Record).GetDailyStats)
		child.GET("/:id/weekly-stats", handler.NewWeeklyStatsHandler(d.Record, d.TaskRepo, d.Points).GetWeeklyStats)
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
		session.GET("/:id", sessionHandler.GetSession)
		session.PUT("/:id", sessionHandler.UpdateSession)
		session.POST("/:id/end", sessionHandler.EndSession)
		session.DELETE("/:id", sessionHandler.DeleteSession)
		session.GET("", sessionHandler.ListSessions)
		session.GET("/child/:childId", sessionHandler.GetChildSessions)
	}

	// ---------- 消息 ----------
	message := api.Group("/messages")
	message.Use(auth)
	{
		messageHandler := handler.NewChatMessageHandler(d.Message)
		message.POST("", messageHandler.SendMessage)
		message.POST("/batch", messageHandler.BatchSendMessages)
		message.GET("/:id", messageHandler.GetMessage)
		message.PUT("/:id", messageHandler.UpdateMessage)
		message.DELETE("/:id", messageHandler.DeleteMessage)
		message.GET("/session/:sessionId", messageHandler.GetSessionMessages)
	}

	// ---------- 任务 ----------
	task := api.Group("/tasks")
	task.Use(auth)
	{
		taskHandler := handler.NewHabitTaskHandler(d.Task)
		task.POST("", taskHandler.CreateTask)
		task.GET("/:id", taskHandler.GetTask)
		task.PUT("/:id", taskHandler.UpdateTask)
		task.POST("/:id/pause", taskHandler.PauseTask)
		task.POST("/:id/resume", taskHandler.ResumeTask)
		task.DELETE("/:id", taskHandler.DeleteTask)
		task.POST("/sort", taskHandler.SortTasks)
		task.GET("", taskHandler.ListTasks)
		task.GET("/child/:childId/active", taskHandler.GetActiveTasks)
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
		recordHandler := handler.NewHabitRecordHandler(d.Record)
		record.POST("/check-in", recordHandler.CheckIn)
		record.GET("/:id", recordHandler.GetRecord)
		record.PUT("/:id", recordHandler.UpdateRecord)
		record.DELETE("/:id", recordHandler.DeleteRecord)
		record.GET("/task/:taskId", recordHandler.GetTaskRecords)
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
	childPoints.Use(auth)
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
		alertHandler := handler.NewChildAlertHandler(d.Alert)
		alert.POST("", alertHandler.CreateAlert)
		alert.GET("/:id", alertHandler.GetAlert)
		alert.PUT("/:id", alertHandler.UpdateAlert)
		alert.POST("/:id/read", alertHandler.MarkAsRead)
		alert.POST("/:id/handle", alertHandler.MarkAsHandled)
		alert.DELETE("/:id", alertHandler.DeleteAlert)
		alert.GET("", alertHandler.ListAlerts)
		alert.GET("/child/:childId", alertHandler.GetChildAlerts)
		alert.GET("/child/:childId/unread", alertHandler.GetUnreadAlerts)
		alert.GET("/child/:childId/unread/count", alertHandler.CountUnreadAlerts)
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
	childEmotion.Use(auth)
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
		achievement.GET("", achievementHandler.GetAllAchievements)
		achievement.GET("/child/:childId", achievementHandler.GetChildAchievements)
		achievement.GET("/child/:childId/unviewed", achievementHandler.GetUnviewedAchievements)
		achievement.POST("/:id/viewed", achievementHandler.MarkViewed)
		achievement.GET("/child/:childId/unviewed/count", achievementHandler.CountUnviewed)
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

	// ---------- 同步（设备端实时通道，公开） ----------
	syncHandler := handler.NewSyncHandler()
	api.GET("/sync", syncHandler.ServeWs)
	api.GET("/sync/poll", syncHandler.ServeWsHTTP)
}

// RegisterHealth 注册健康检查端点。
func RegisterHealth(r *gin.Engine) {
	r.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{"status": "ok"})
	})
}

// authMiddleware 返回强制鉴权中间件。
//
// Tokens 为 nil 时返回空处理器（不鉴权），供测试或本地调试使用。
func (d *Dependencies) authMiddleware() gin.HandlerFunc {
	if d.Tokens == nil {
		return func(c *gin.Context) { c.Next() }
	}
	return middleware.RequireAuth(d.Tokens)
}
