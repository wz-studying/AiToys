package handler

import (
	"strconv"

	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

func pathID(c *gin.Context, names ...string) (int64, bool, bool) {
	for _, name := range names {
		raw := c.Param(name)
		if raw == "" {
			continue
		}
		id, err := strconv.ParseInt(raw, 10, 64)
		if err != nil || id <= 0 {
			Fail(c, 40001, "ID格式错误")
			return 0, true, false
		}
		return id, true, true
	}
	return 0, false, true
}

func ChildOwner(childSvc *service.ChildInfoService) gin.HandlerFunc {
	return func(c *gin.Context) {
		childID, found, ok := pathID(c, "childId", "id")
		if !found {
			Fail(c, 40001, "缺少ID参数")
			c.Abort()
			return
		}
		if !ok {
			c.Abort()
			return
		}
		if !requireChildOwner(c, childSvc, childID) {
			c.Abort()
			return
		}
		c.Next()
	}
}

// requireChildOwner 校验儿童归属，失败时已写入响应。
func requireChildOwner(c *gin.Context, childSvc *service.ChildInfoService, childID int64) bool {
	child, err := childSvc.GetChild(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50004, "资源不存在")
		return false
	}
	return requireOwner(c, child.UserID)
}

func TaskOwner(taskSvc *service.HabitTaskService, childSvc *service.ChildInfoService) gin.HandlerFunc {
	return func(c *gin.Context) {
		taskID, found, ok := pathID(c, "taskId", "id")
		if !found {
			c.Next()
			return
		}
		if !ok {
			c.Abort()
			return
		}

		task, err := taskSvc.GetTask(c.Request.Context(), taskID)
		if err != nil {
			Fail(c, 50004, "资源不存在")
			c.Abort()
			return
		}
		if !requireChildOwner(c, childSvc, task.ChildID) {
			c.Abort()
			return
		}
		c.Next()
	}
}

// SessionOwner 校验会话归属：会话 → 儿童 → 用户。
func SessionOwner(sessionSvc *service.ChatSessionService, childSvc *service.ChildInfoService) gin.HandlerFunc {
	return func(c *gin.Context) {
		sessionID, found, ok := pathID(c, "sessionId", "id")
		if !found {
			c.Next()
			return
		}
		if !ok {
			c.Abort()
			return
		}

		session, err := sessionSvc.GetSession(c.Request.Context(), sessionID)
		if err != nil {
			Fail(c, 50004, "资源不存在")
			c.Abort()
			return
		}
		if !requireChildOwner(c, childSvc, session.ChildID) {
			c.Abort()
			return
		}
		c.Next()
	}
}

// MessageOwner 校验消息归属：消息 → 会话 → 儿童 → 用户。
func MessageOwner(messageSvc *service.ChatMessageService, sessionSvc *service.ChatSessionService, childSvc *service.ChildInfoService) gin.HandlerFunc {
	return func(c *gin.Context) {
		messageID, found, ok := pathID(c, "id")
		if !found {
			c.Next()
			return
		}
		if !ok {
			c.Abort()
			return
		}

		msg, err := messageSvc.GetMessage(c.Request.Context(), messageID)
		if err != nil {
			Fail(c, 50004, "资源不存在")
			c.Abort()
			return
		}
		session, err := sessionSvc.GetSession(c.Request.Context(), msg.SessionID)
		if err != nil {
			Fail(c, 50004, "资源不存在")
			c.Abort()
			return
		}
		if !requireChildOwner(c, childSvc, session.ChildID) {
			c.Abort()
			return
		}
		c.Next()
	}
}

// AlertOwner 校验预警归属：预警 → 儿童 → 用户。
func AlertOwner(alertSvc *service.ChildAlertService, childSvc *service.ChildInfoService) gin.HandlerFunc {
	return func(c *gin.Context) {
		alertID, found, ok := pathID(c, "id")
		if !found {
			c.Next()
			return
		}
		if !ok {
			c.Abort()
			return
		}

		alert, err := alertSvc.GetAlert(c.Request.Context(), alertID)
		if err != nil {
			Fail(c, 50004, "资源不存在")
			c.Abort()
			return
		}
		if !requireChildOwner(c, childSvc, alert.ChildID) {
			c.Abort()
			return
		}
		c.Next()
	}
}
