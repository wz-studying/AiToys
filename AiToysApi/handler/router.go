package handler

import (
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// RouterRegister 路由注册器
type RouterRegister struct {
	UserHandler        *UserHandler
	ChildInfoHandler   *ChildInfoHandler
	DeviceHandler      *DeviceHandler
	SessionHandler     *ChatSessionHandler
	MessageHandler     *ChatMessageHandler
	TaskHandler        *HabitTaskHandler
	RecordHandler      *HabitRecordHandler
	PointsHandler      *ChildPointsHandler
	AlertHandler       *ChildAlertHandler
	EmotionHandler     *EmotionHandler
	AchievementHandler *AchievementHandler
	DailyStatsHandler  *DailyStatsHandler
}

// NewRouterRegister 创建路由注册器
func NewRouterRegister(
	userSvc *service.UserService,
	childSvc *service.ChildInfoService,
	deviceSvc *service.DeviceService,
	sessionSvc *service.ChatSessionService,
	messageSvc *service.ChatMessageService,
	taskSvc *service.HabitTaskService,
	recordSvc *service.HabitRecordService,
	pointsSvc *service.ChildPointsService,
	alertSvc *service.ChildAlertService,
	emotionSvc *service.EmotionService,
	achievementSvc *service.AchievementService,
) *RouterRegister {
	return &RouterRegister{
		UserHandler:        NewUserHandler(userSvc),
		ChildInfoHandler:   NewChildInfoHandler(childSvc),
		DeviceHandler:      NewDeviceHandler(deviceSvc),
		SessionHandler:     NewChatSessionHandler(sessionSvc),
		MessageHandler:     NewChatMessageHandler(messageSvc),
		TaskHandler:        NewHabitTaskHandler(taskSvc),
		RecordHandler:      NewHabitRecordHandler(recordSvc),
		PointsHandler:      NewChildPointsHandler(pointsSvc),
		AlertHandler:       NewChildAlertHandler(alertSvc),
		EmotionHandler:     NewEmotionHandler(emotionSvc),
		AchievementHandler: NewAchievementHandler(achievementSvc),
		DailyStatsHandler:  NewDailyStatsHandler(pointsSvc, emotionSvc, recordSvc),
	}
}

// RegisterRoutes 注册所有路由
func (r *RouterRegister) RegisterRoutes(rg *gin.RouterGroup) {
	// 用户路由
	user := rg.Group("/users")
	{
		user.POST("/register", r.UserHandler.RegisterUser)
		user.POST("/login", r.UserHandler.Login)
		user.GET("/:id", r.UserHandler.GetUser)
		user.PUT("/:id", r.UserHandler.UpdateUser)
		user.PUT("/:id/status", r.UserHandler.UpdateUserStatus)
		user.PUT("/:id/password", r.UserHandler.ChangePassword)
		user.DELETE("/:id", r.UserHandler.DeleteUser)
		user.GET("", r.UserHandler.ListUsers)
	}

	// 儿童路由
	child := rg.Group("/children")
	{
		child.POST("", r.ChildInfoHandler.CreateChild)
		child.GET("/:id", r.ChildInfoHandler.GetChild)
		child.PUT("/:id", r.ChildInfoHandler.UpdateChild)
		child.DELETE("/:id", r.ChildInfoHandler.DeleteChild)
		child.GET("", r.ChildInfoHandler.ListChildren)
		child.GET("/user/:id", r.ChildInfoHandler.GetUserChildren)
		child.GET("/current/daily-stats", r.DailyStatsHandler.GetDailyStats)
	}

	// 设备路由
	device := rg.Group("/devices")
	{
		device.POST("/register", r.DeviceHandler.RegisterDevice)
		device.GET("/:id", r.DeviceHandler.GetDevice)
		device.GET("/sn/:sn", r.DeviceHandler.GetDeviceBySN)
		device.PUT("/:id", r.DeviceHandler.UpdateDevice)
		device.PUT("/:id/mode", r.DeviceHandler.UpdateMode)
		device.PUT("/:id/vision", r.DeviceHandler.UpdateVisionSettings)
		device.POST("/:id/bind", r.DeviceHandler.BindDevice)
		device.POST("/:id/unbind", r.DeviceHandler.UnbindDevice)
		device.DELETE("/:id", r.DeviceHandler.DeleteDevice)
		device.GET("", r.DeviceHandler.ListDevices)
		device.GET("/user/:id", r.DeviceHandler.GetUserDevices)
	}

	// 会话路由
	session := rg.Group("/sessions")
	{
		session.POST("", r.SessionHandler.CreateSession)
		session.GET("/:id", r.SessionHandler.GetSession)
		session.PUT("/:id", r.SessionHandler.UpdateSession)
		session.POST("/:id/end", r.SessionHandler.EndSession)
		session.DELETE("/:id", r.SessionHandler.DeleteSession)
		session.GET("", r.SessionHandler.ListSessions)
		session.GET("/child/:childId", r.SessionHandler.GetChildSessions)
	}

	// 消息路由
	message := rg.Group("/messages")
	{
		message.POST("", r.MessageHandler.SendMessage)
		message.POST("/batch", r.MessageHandler.BatchSendMessages)
		message.GET("/:id", r.MessageHandler.GetMessage)
		message.PUT("/:id", r.MessageHandler.UpdateMessage)
		message.DELETE("/:id", r.MessageHandler.DeleteMessage)
		message.GET("/session/:sessionId", r.MessageHandler.GetSessionMessages)
	}

	// 任务路由
	task := rg.Group("/tasks")
	{
		task.POST("", r.TaskHandler.CreateTask)
		task.GET("/:id", r.TaskHandler.GetTask)
		task.PUT("/:id", r.TaskHandler.UpdateTask)
		task.POST("/:id/pause", r.TaskHandler.PauseTask)
		task.POST("/:id/resume", r.TaskHandler.ResumeTask)
		task.DELETE("/:id", r.TaskHandler.DeleteTask)
		task.GET("", r.TaskHandler.ListTasks)
		task.GET("/child/:childId/active", r.TaskHandler.GetActiveTasks)
	}

	// 习惯提醒路由（独立于 /tasks）
	habit := rg.Group("/habit")
	{
		habit.POST("/remind", r.TaskHandler.SendReminder)
	}

	// 打卡路由
	record := rg.Group("/records")
	{
		record.POST("/check-in", r.RecordHandler.CheckIn)
		record.GET("/:id", r.RecordHandler.GetRecord)
		record.PUT("/:id", r.RecordHandler.UpdateRecord)
		record.DELETE("/:id", r.RecordHandler.DeleteRecord)
		record.GET("/task/:taskId", r.RecordHandler.GetTaskRecords)
	}

	// 积分路由
	points := rg.Group("/points")
	{
		points.GET("/child/:childId", r.PointsHandler.GetPoints)
		points.POST("/add", r.PointsHandler.AddPoints)
		points.POST("/use", r.PointsHandler.UsePoints)
		points.GET("/child/:childId/transactions", r.PointsHandler.GetTransactions)
	}

	// 预警路由
	alert := rg.Group("/alerts")
	{
		alert.POST("", r.AlertHandler.CreateAlert)
		alert.GET("/:id", r.AlertHandler.GetAlert)
		alert.PUT("/:id", r.AlertHandler.UpdateAlert)
		alert.POST("/:id/read", r.AlertHandler.MarkAsRead)
		alert.POST("/:id/handle", r.AlertHandler.MarkAsHandled)
		alert.DELETE("/:id", r.AlertHandler.DeleteAlert)
		alert.GET("", r.AlertHandler.ListAlerts)
		alert.GET("/child/:childId", r.AlertHandler.GetChildAlerts)
		alert.GET("/child/:childId/unread", r.AlertHandler.GetUnreadAlerts)
		alert.GET("/child/:childId/unread/count", r.AlertHandler.CountUnreadAlerts)
	}

	// 情绪日记路由
	emotion := rg.Group("/emotions")
	{
		emotion.POST("", r.EmotionHandler.RecordEmotion)
		emotion.GET("/today/:id", r.EmotionHandler.GetTodayEmotion)
		emotion.GET("/latest/:id", r.EmotionHandler.GetLatestEmotion)
		emotion.GET("/history/:id", r.EmotionHandler.GetEmotionHistory)
		emotion.POST("/:id/viewed", r.EmotionHandler.MarkEmotionViewed)
		emotion.GET("/alerts/:childId", r.EmotionHandler.GetUnviewedAlerts)
	}

	// 成就路由
	achievement := rg.Group("/achievements")
	{
		achievement.GET("", r.AchievementHandler.GetAllAchievements)
		achievement.GET("/child/:childId", r.AchievementHandler.GetChildAchievements)
		achievement.GET("/child/:childId/unviewed", r.AchievementHandler.GetUnviewedAchievements)
		achievement.POST("/:id/viewed", r.AchievementHandler.MarkViewed)
		achievement.GET("/child/:childId/unviewed/count", r.AchievementHandler.CountUnviewed)
	}
}
