package handler

import (
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// HabitRecordHandler 打卡记录HTTP处理器
type HabitRecordHandler struct {
	recordSvc *service.HabitRecordService
	taskSvc   *service.HabitTaskService
	childSvc  *service.ChildInfoService
}

// NewHabitRecordHandler 创建打卡Handler
func NewHabitRecordHandler(recordSvc *service.HabitRecordService, taskSvc *service.HabitTaskService, childSvc *service.ChildInfoService) *HabitRecordHandler {
	return &HabitRecordHandler{recordSvc: recordSvc, taskSvc: taskSvc, childSvc: childSvc}
}

// CheckIn 打卡
func (h *HabitRecordHandler) CheckIn(c *gin.Context) {
	var req service.HabitCheckInReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	// 任务必须属于当前用户名下的儿童
	task, err := h.taskSvc.GetTask(c.Request.Context(), req.TaskID)
	if err != nil {
		Fail(c, 50004, "任务不存在")
		return
	}
	child, err := h.childSvc.GetChild(c.Request.Context(), task.ChildID)
	if err != nil || !requireOwner(c, child.UserID) {
		if err != nil {
			Fail(c, 50004, "任务不存在")
		}
		return
	}

	record, err := h.recordSvc.CheckIn(c.Request.Context(), &req)
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, record)
}

// GetRecord 获取打卡记录
func (h *HabitRecordHandler) GetRecord(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	record, err := h.recordSvc.GetRecord(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "记录不存在")
		return
	}

	Success(c, record)
}

// GetTaskRecords 获取任务的打卡记录
func (h *HabitRecordHandler) GetTaskRecords(c *gin.Context) {
	taskIDStr := c.Param("taskId")
	var taskID int64
	if _, err := scanInt64(taskIDStr, &taskID); err != nil {
		Fail(c, 40001, "任务ID格式错误")
		return
	}

	limit := 30
	if limitStr := c.Query("limit"); limitStr != "" {
		var l int
		if _, err := scanInt(limitStr, &l); err == nil && l > 0 {
			limit = l
		}
	}

	records, err := h.recordSvc.GetTaskRecords(c.Request.Context(), taskID, limit)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, records)
}

// UpdateRecord 更新记录
func (h *HabitRecordHandler) UpdateRecord(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req service.HabitRecordUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	req.OperatorID = GetOperatorID(c)

	if err := h.recordSvc.UpdateRecord(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// DeleteRecord 删除记录
func (h *HabitRecordHandler) DeleteRecord(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.recordSvc.DeleteRecord(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// GetTodaySummary 获取今日打卡汇总
func (h *HabitRecordHandler) GetTodaySummary(c *gin.Context) {
	childIDStr := c.Query("childId")
	var childID int64
	if _, err := scanInt64(childIDStr, &childID); err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	summary, err := h.recordSvc.GetTodaySummary(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}
	if summary.TotalDue > 0 {
		summary.CompletionRate = float64(summary.CompletedCount) / float64(summary.TotalDue)
	}

	Success(c, summary)
}

// GetMonthCalendar 获取月历打卡数据
func (h *HabitRecordHandler) GetMonthCalendar(c *gin.Context) {
	yearStr := c.Param("year")
	monthStr := c.Param("month")
	childIDStr := c.Query("childId")

	var year, month int
	var childID int64

	if _, err := scanInt(yearStr, &year); err != nil || year < 2000 || year > 2100 {
		Fail(c, 40001, "年份格式错误")
		return
	}
	if _, err := scanInt(monthStr, &month); err != nil || month < 1 || month > 12 {
		Fail(c, 40001, "月份格式错误")
		return
	}
	if _, err := scanInt64(childIDStr, &childID); err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	cal, err := h.recordSvc.GetMonthCalendar(c.Request.Context(), childID, year, month)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, cal)
}
