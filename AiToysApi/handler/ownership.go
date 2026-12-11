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
			c.Next()
			return
		}
		if !ok {
			c.Abort()
			return
		}

		child, err := childSvc.GetChild(c.Request.Context(), childID)
		if err != nil {
			Fail(c, 50004, "资源不存在")
			c.Abort()
			return
		}
		if !requireOwner(c, child.UserID) {
			c.Abort()
			return
		}

		c.Next()
	}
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
		child, err := childSvc.GetChild(c.Request.Context(), task.ChildID)
		if err != nil {
			Fail(c, 50004, "资源不存在")
			c.Abort()
			return
		}
		if !requireOwner(c, child.UserID) {
			c.Abort()
			return
		}

		c.Next()
	}
}
