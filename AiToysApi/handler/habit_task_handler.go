package handler

import (
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"
	"log"

	"github.com/gin-gonic/gin"
)

// HabitTaskHandler 任务HTTP处理器
type HabitTaskHandler struct {
	taskSvc *service.HabitTaskService
}

// NewHabitTaskHandler 创建任务Handler
func NewHabitTaskHandler(taskSvc *service.HabitTaskService) *HabitTaskHandler {
	return &HabitTaskHandler{taskSvc: taskSvc}
}

// CreateTask 创建任务
func (h *HabitTaskHandler) CreateTask(c *gin.Context) {
	var req service.HabitTaskCreateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	task, err := h.taskSvc.CreateTask(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, task)
}

// GetTask 获取任务
func (h *HabitTaskHandler) GetTask(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	task, err := h.taskSvc.GetTask(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "任务不存在")
		return
	}

	Success(c, task)
}

// GetActiveTasks 获取儿童启用任务
func (h *HabitTaskHandler) GetActiveTasks(c *gin.Context) {
	childIDStr := c.Param("childId")
	var childID int64
	if _, err := scanInt64(childIDStr, &childID); err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	tasks, err := h.taskSvc.GetActiveTasks(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, tasks)
}

// UpdateTask 更新任务
func (h *HabitTaskHandler) UpdateTask(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req service.HabitTaskUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	req.OperatorID = GetOperatorID(c)

	if err := h.taskSvc.UpdateTask(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// PauseTask 暂停任务
func (h *HabitTaskHandler) PauseTask(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.taskSvc.PauseTask(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// ResumeTask 启用任务
func (h *HabitTaskHandler) ResumeTask(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.taskSvc.ResumeTask(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// DeleteTask 删除任务
func (h *HabitTaskHandler) DeleteTask(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.taskSvc.DeleteTask(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// SortTasks 批量排序任务
func (h *HabitTaskHandler) SortTasks(c *gin.Context) {
	var req service.HabitTaskSortReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	if err := h.taskSvc.SortTasks(c.Request.Context(), req.TaskIDs, req.OperatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// SendReminder 发送习惯提醒
func (h *HabitTaskHandler) SendReminder(c *gin.Context) {
	var req service.SendReminderReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	log.Printf("[HabitTaskHandler.SendReminder] 收到请求: TaskID=%d, ChildID=%v, Channel=%s",
		req.TaskID, req.ChildID, req.Channel)

	resp, err := h.taskSvc.SendReminder(c.Request.Context(), &req)
	if err != nil {
		log.Printf("[HabitTaskHandler.SendReminder] 业务错误: %v", err)
		Fail(c, 50001, err.Error())
		return
	}

	log.Printf("[HabitTaskHandler.SendReminder] 返回: Success=%v, Message=%s, DeviceOnline=%v",
		resp.Success, resp.Message, resp.DeviceOnline)

	Success(c, resp)
}

// ListTasks 任务列表
func (h *HabitTaskHandler) ListTasks(c *gin.Context) {
	var req service.HabitTaskListReq
	if err := c.ShouldBindQuery(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	if req.Limit <= 0 {
		req.Limit = 20
	}
	if req.Limit > 200 {
		req.Limit = 200
	}

	if statusStr := c.Query("status"); statusStr != "" {
		var status int
		if _, err := scanInt(statusStr, &status); err == nil {
			s := entity.HabitTaskStatus(status)
			req.Status = &s
		}
	}

	resp, err := h.taskSvc.ListTasks(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, ListResp{
		List:  resp.List,
		Total: resp.Total,
	})
}
