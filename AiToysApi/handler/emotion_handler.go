package handler

import (
	"time"

	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// EmotionHandler 情绪日记HTTP处理器
type EmotionHandler struct {
	emotionSvc *service.EmotionService
}

// NewEmotionHandler 创建情绪Handler
func NewEmotionHandler(emotionSvc *service.EmotionService) *EmotionHandler {
	return &EmotionHandler{emotionSvc: emotionSvc}
}

// RecordEmotion 记录情绪
func (h *EmotionHandler) RecordEmotion(c *gin.Context) {
	var req service.EmotionRecordReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	log, err := h.emotionSvc.RecordEmotion(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, log)
}

// GetTodayEmotion 获取今日情绪
func (h *EmotionHandler) GetTodayEmotion(c *gin.Context) {
	childID, ok := parseIDParam(c)
	if !ok {
		return
	}

	log, err := h.emotionSvc.GetTodayEmotion(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50004, "今日暂无情绪记录")
		return
	}

	Success(c, log)
}

// GetLatestEmotion 获取最新情绪
func (h *EmotionHandler) GetLatestEmotion(c *gin.Context) {
	childID, ok := parseIDParam(c)
	if !ok {
		return
	}

	log, err := h.emotionSvc.GetLatestEmotion(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50004, "暂无情绪记录")
		return
	}

	Success(c, log)
}

// GetEmotionHistory 获取情绪历史
func (h *EmotionHandler) GetEmotionHistory(c *gin.Context) {
	childID, ok := parseIDParam(c)
	if !ok {
		return
	}

	startDate := c.Query("startDate")
	endDate := c.Query("endDate")

	var start, end time.Time
	var err error

	if startDate != "" {
		start, err = time.Parse("2006-01-02", startDate)
		if err != nil {
			Fail(c, 40001, "开始日期格式错误")
			return
		}
	} else {
		start = time.Now().AddDate(0, -1, 0)
	}

	if endDate != "" {
		end, err = time.Parse("2006-01-02", endDate)
		if err != nil {
			Fail(c, 40001, "结束日期格式错误")
			return
		}
	} else {
		end = time.Now()
	}

	logs, err := h.emotionSvc.GetEmotionHistory(c.Request.Context(), childID, start, end)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, logs)
}

// MarkEmotionViewed 标记情绪记录已查看
func (h *EmotionHandler) MarkEmotionViewed(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	if err := h.emotionSvc.MarkEmotionViewed(c.Request.Context(), id); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// GetUnviewedAlerts 获取未查看的情绪预警
func (h *EmotionHandler) GetUnviewedAlerts(c *gin.Context) {
	childID, ok := parseIDParam(c)
	if !ok {
		return
	}

	logs, err := h.emotionSvc.GetUnviewedEmotionAlerts(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, logs)
}
