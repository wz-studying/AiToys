package handler

import (
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// ChildPointsHandler 积分HTTP处理器
type ChildPointsHandler struct {
	pointsSvc *service.ChildPointsService
}

// NewChildPointsHandler 创建积分Handler
func NewChildPointsHandler(pointsSvc *service.ChildPointsService) *ChildPointsHandler {
	return &ChildPointsHandler{pointsSvc: pointsSvc}
}

// GetPoints 获取积分
func (h *ChildPointsHandler) GetPoints(c *gin.Context) {
	childIDStr := c.Param("childId")
	var childID int64
	if _, err := scanInt64(childIDStr, &childID); err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	points, err := h.pointsSvc.GetPoints(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, points)
}

// AddPoints 增加积分
func (h *ChildPointsHandler) AddPoints(c *gin.Context) {
	var req service.PointsAddReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	if err := h.pointsSvc.AddPoints(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// UsePoints 使用积分
func (h *ChildPointsHandler) UsePoints(c *gin.Context) {
	var req service.PointsUseReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	if err := h.pointsSvc.UsePoints(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// GetTransactions 获取积分流水
func (h *ChildPointsHandler) GetTransactions(c *gin.Context) {
	childIDStr := c.Param("childId")
	var childID int64
	if _, err := scanInt64(childIDStr, &childID); err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	limit := 30
	if limitStr := c.Query("limit"); limitStr != "" {
		var l int
		if _, err := scanInt(limitStr, &l); err == nil && l > 0 {
			limit = l
		}
	}

	trans, err := h.pointsSvc.GetTransactions(c.Request.Context(), childID, limit)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, trans)
}

// _ 防止 unused 警告
var _ = entity.JSONB{}