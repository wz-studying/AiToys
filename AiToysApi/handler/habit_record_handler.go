package handler

import (
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// HabitRecordHandler 打卡记录HTTP处理器
type HabitRecordHandler struct {
	recordSvc *service.HabitRecordService
}

// NewHabitRecordHandler 创建打卡Handler
func NewHabitRecordHandler(recordSvc *service.HabitRecordService) *HabitRecordHandler {
	return &HabitRecordHandler{recordSvc: recordSvc}
}

// CheckIn 打卡
func (h *HabitRecordHandler) CheckIn(c *gin.Context) {
	var req service.HabitCheckInReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	record, err := h.recordSvc.CheckIn(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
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