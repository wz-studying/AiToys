package router

import (
	"aitoys/aitoysapi/handler"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// RouterRegister 路由注册器
type RouterRegister struct {
	UserHandler        *handler.UserHandler
	ChildInfoHandler   *handler.ChildInfoHandler
	DeviceHandler      *handler.DeviceHandler
	ChatSessionHandler *handler.ChatSessionHandler
	ChatMessageHandler *handler.ChatMessageHandler
	HabitTaskHandler   *handler.HabitTaskHandler
	HabitRecordHandler *handler.HabitRecordHandler
	ChildPointsHandler *handler.ChildPointsHandler
	ChildAlertHandler  *handler.ChildAlertHandler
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
) *RouterRegister {
	return &RouterRegister{
		UserHandler:        handler.NewUserHandler(userSvc),
		ChildInfoHandler:   handler.NewChildInfoHandler(childSvc),
		DeviceHandler:      handler.NewDeviceHandler(deviceSvc),
		ChatSessionHandler: handler.NewChatSessionHandler(sessionSvc),
		ChatMessageHandler: handler.NewChatMessageHandler(messageSvc),
		HabitTaskHandler:   handler.NewHabitTaskHandler(taskSvc),
		HabitRecordHandler: handler.NewHabitRecordHandler(recordSvc),
		ChildPointsHandler: handler.NewChildPointsHandler(pointsSvc),
		ChildAlertHandler:  handler.NewChildAlertHandler(alertSvc),
	}
}

// RegisterRoutes 注册所有路由
func (r *RouterRegister) RegisterRoutes(rg *gin.RouterGroup) {
	// 用户路由
	userGroup := rg.Group("/users")
	{
		userGroup.POST("/register", r.UserHandler.RegisterUser)
		userGroup.POST("/login", r.UserHandler.Login)
		userGroup.GET("/:id", r.UserHandler.GetUser)
		userGroup.PUT("/:id", r.UserHandler.UpdateUser)
		userGroup.PUT("/:id/status", r.UserHandler.UpdateUserStatus)
		userGroup.PUT("/:id/password", r.UserHandler.ChangePassword)
		userGroup.DELETE("/:id", r.UserHandler.DeleteUser)
		userGroup.GET("", r.UserHandler.ListUsers)
	}

	// 儿童路由
	childGroup := rg.Group("/children")
	{
		childGroup.POST("", r.ChildInfoHandler.CreateChild)
		childGroup.GET("/:id", r.ChildInfoHandler.GetChild)
		childGroup.PUT("/:id", r.ChildInfoHandler.UpdateChild)
		childGroup.DELETE("/:id", r.ChildInfoHandler.DeleteChild)
		childGroup.GET("", r.ChildInfoHandler.ListChildren)
		childGroup.GET("/user/:id", r.ChildInfoHandler.GetUserChildren)
	}

	// 设备路由
	deviceGroup := rg.Group("/devices")
	{
		deviceGroup.POST("/register", r.DeviceHandler.RegisterDevice)
		deviceGroup.GET("/:id", r.DeviceHandler.GetDevice)
		deviceGroup.GET("/sn/:sn", r.DeviceHandler.GetDeviceBySN)
		deviceGroup.PUT("/:id", r.DeviceHandler.UpdateDevice)
		deviceGroup.POST("/:id/bind", r.DeviceHandler.BindDevice)
		deviceGroup.POST("/:id/unbind", r.DeviceHandler.UnbindDevice)
		deviceGroup.DELETE("/:id", r.DeviceHandler.DeleteDevice)
		deviceGroup.GET("", r.DeviceHandler.ListDevices)
		deviceGroup.GET("/user/:id", r.DeviceHandler.GetUserDevices)
	}

	// 会话路由
	sessionGroup := rg.Group("/sessions")
	{
		sessionGroup.POST("", r.ChatSessionHandler.CreateSession)
		sessionGroup.GET("/:id", r.ChatSessionHandler.GetSession)
		sessionGroup.PUT("/:id", r.ChatSessionHandler.UpdateSession)
		sessionGroup.POST("/:id/end", r.ChatSessionHandler.EndSession)
		sessionGroup.DELETE("/:id", r.ChatSessionHandler.DeleteSession)
		sessionGroup.GET("", r.ChatSessionHandler.ListSessions)
		sessionGroup.GET("/child/:childId", r.ChatSessionHandler.GetChildSessions)
	}

	// 消息路由
	messageGroup := rg.Group("/messages")
	{
		messageGroup.POST("", r.ChatMessageHandler.SendMessage)
		messageGroup.POST("/batch", r.ChatMessageHandler.BatchSendMessages)
		messageGroup.GET("/:id", r.ChatMessageHandler.GetMessage)
		messageGroup.PUT("/:id", r.ChatMessageHandler.UpdateMessage)
		messageGroup.DELETE("/:id", r.ChatMessageHandler.DeleteMessage)
		messageGroup.GET("/session/:sessionId", r.ChatMessageHandler.GetSessionMessages)
	}

	// 任务路由
	taskGroup := rg.Group("/tasks")
	{
		taskGroup.POST("", r.HabitTaskHandler.CreateTask)
		taskGroup.GET("/:id", r.HabitTaskHandler.GetTask)
		taskGroup.PUT("/:id", r.HabitTaskHandler.UpdateTask)
		taskGroup.POST("/:id/pause", r.HabitTaskHandler.PauseTask)
		taskGroup.POST("/:id/resume", r.HabitTaskHandler.ResumeTask)
		taskGroup.DELETE("/:id", r.HabitTaskHandler.DeleteTask)
		taskGroup.GET("", r.HabitTaskHandler.ListTasks)
		taskGroup.GET("/child/:childId/active", r.HabitTaskHandler.GetActiveTasks)
	}

	// 打卡路由
	recordGroup := rg.Group("/records")
	{
		recordGroup.POST("/check-in", r.HabitRecordHandler.CheckIn)
		recordGroup.GET("/:id", r.HabitRecordHandler.GetRecord)
		recordGroup.PUT("/:id", r.HabitRecordHandler.UpdateRecord)
		recordGroup.DELETE("/:id", r.HabitRecordHandler.DeleteRecord)
		recordGroup.GET("/task/:taskId", r.HabitRecordHandler.GetTaskRecords)
	}

	// 积分路由
	pointsGroup := rg.Group("/points")
	{
		pointsGroup.GET("/child/:childId", r.ChildPointsHandler.GetPoints)
		pointsGroup.POST("/add", r.ChildPointsHandler.AddPoints)
		pointsGroup.POST("/use", r.ChildPointsHandler.UsePoints)
		pointsGroup.GET("/child/:childId/transactions", r.ChildPointsHandler.GetTransactions)
	}

	// 预警路由
	alertGroup := rg.Group("/alerts")
	{
		alertGroup.POST("", r.ChildAlertHandler.CreateAlert)
		alertGroup.GET("/:id", r.ChildAlertHandler.GetAlert)
		alertGroup.PUT("/:id", r.ChildAlertHandler.UpdateAlert)
		alertGroup.POST("/:id/read", r.ChildAlertHandler.MarkAsRead)
		alertGroup.POST("/:id/handle", r.ChildAlertHandler.MarkAsHandled)
		alertGroup.DELETE("/:id", r.ChildAlertHandler.DeleteAlert)
		alertGroup.GET("", r.ChildAlertHandler.ListAlerts)
		alertGroup.GET("/child/:childId", r.ChildAlertHandler.GetChildAlerts)
		alertGroup.GET("/child/:childId/unread", r.ChildAlertHandler.GetUnreadAlerts)
		alertGroup.GET("/child/:childId/unread/count", r.ChildAlertHandler.CountUnreadAlerts)
	}
}
