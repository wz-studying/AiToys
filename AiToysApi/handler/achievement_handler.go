package handler

import (
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// AchievementHandler 成就HTTP处理器
type AchievementHandler struct {
	achievementSvc *service.AchievementService
}

// NewAchievementHandler 创建成就Handler
func NewAchievementHandler(achievementSvc *service.AchievementService) *AchievementHandler {
	return &AchievementHandler{achievementSvc: achievementSvc}
}

// GetAllAchievements 获取所有可用成就
func (h *AchievementHandler) GetAllAchievements(c *gin.Context) {
	achievements, err := h.achievementSvc.GetAllAchievements(c.Request.Context())
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, achievements)
}

// GetChildAchievements 获取儿童已解锁成就
func (h *AchievementHandler) GetChildAchievements(c *gin.Context) {
	childID, ok := parseIDParam(c)
	if !ok {
		return
	}

	achievements, err := h.achievementSvc.GetChildAchievements(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, achievements)
}

// GetUnviewedAchievements 获取未查看的新成就
func (h *AchievementHandler) GetUnviewedAchievements(c *gin.Context) {
	childID, ok := parseIDParam(c)
	if !ok {
		return
	}

	achievements, err := h.achievementSvc.GetUnviewedAchievements(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, achievements)
}

// MarkViewed 标记成就已查看
func (h *AchievementHandler) MarkViewed(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	if err := h.achievementSvc.MarkViewed(c.Request.Context(), id); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// CountUnviewed 统计未查看成就数量
func (h *AchievementHandler) CountUnviewed(c *gin.Context) {
	childID, ok := parseIDParam(c)
	if !ok {
		return
	}

	count, err := h.achievementSvc.CountUnviewed(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, map[string]interface{}{"count": count})
}
