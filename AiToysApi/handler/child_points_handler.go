package handler

import (
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"
	"strconv"

	"github.com/gin-gonic/gin"
)

// PointsProduct 商品（积分商城）
type PointsProduct struct {
	ID    int64  `json:"id"`
	Name  string `json:"name"`
	Icon  string `json:"icon"`
	Cost  int    `json:"cost"`
	Stock int    `json:"stock"`
}

// PointsOverviewResponse 积分总览响应
type PointsOverviewResponse struct {
	ChildID         int64 `json:"childId"`
	TotalPoints     int   `json:"totalPoints"`
	AvailablePoints int   `json:"availablePoints"`
	SpentPoints     int   `json:"spentPoints"`
	EarnedPoints    int   `json:"earnedPoints"`
}

// PointsTrendPoint 趋势数据点
type PointsTrendPoint struct {
	Date   string `json:"date"`
	Points int    `json:"points"`
}

// PointsPageResponse 分页响应
type PointsPageResponse struct {
	List     interface{} `json:"list"`
	Total    int64       `json:"total"`
	Page     int         `json:"page"`
	PageSize int         `json:"pageSize"`
	HasMore  bool        `json:"hasMore"`
}

// MOCK_PRODUCTS 内置商品列表
var MOCK_PRODUCTS = []PointsProduct{
	{ID: 1, Name: "额外游戏时间30分钟", Icon: "🎮", Cost: 50, Stock: 999},
	{ID: 2, Name: "周末电影选择权", Icon: "🎬", Cost: 80, Stock: 999},
	{ID: 3, Name: "冰淇淋一份", Icon: "🍦", Cost: 30, Stock: 999},
	{ID: 4, Name: "玩具小奖励", Icon: "🎁", Cost: 100, Stock: 50},
	{ID: 5, Name: "取消一项家务", Icon: "✨", Cost: 60, Stock: 999},
	{ID: 6, Name: "家庭影院之夜", Icon: "🏠", Cost: 120, Stock: 999},
}

// ChildPointsHandler 积分HTTP处理器
type ChildPointsHandler struct {
	pointsSvc *service.ChildPointsService
}

// NewChildPointsHandler 创建积分Handler
func NewChildPointsHandler(pointsSvc *service.ChildPointsService) *ChildPointsHandler {
	return &ChildPointsHandler{pointsSvc: pointsSvc}
}

// GetPoints 获取积分总览（GET /children/:id/points）
func (h *ChildPointsHandler) GetPoints(c *gin.Context) {
	childIDStr := c.Param("id")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	points, err := h.pointsSvc.GetPoints(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	available := points.TotalPoints - points.UsedPoints
	if available < 0 {
		available = 0
	}

	Success(c, PointsOverviewResponse{
		ChildID:         childID,
		TotalPoints:     points.TotalPoints,
		AvailablePoints: available,
		SpentPoints:     points.UsedPoints,
		EarnedPoints:    points.TotalPoints,
	})
}

// GetTrend 获取积分趋势（GET /children/:id/points/trend）
func (h *ChildPointsHandler) GetTrend(c *gin.Context) {
	childIDStr := c.Param("id")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	days := 7
	if daysStr := c.Query("days"); daysStr != "" {
		if d, err := strconv.Atoi(daysStr); err == nil && d > 0 {
			days = d
		}
	}

	trend, err := h.pointsSvc.GetTrend(c.Request.Context(), childID, days)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, trend)
}

// GetTransactions 获取积分流水（GET /children/:id/points/transactions）
func (h *ChildPointsHandler) GetTransactions(c *gin.Context) {
	childIDStr := c.Param("id")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	page := 1
	pageSize := 20
	transType := c.Query("type")

	if p := c.Query("page"); p != "" {
		if v, err := strconv.Atoi(p); err == nil && v > 0 {
			page = v
		}
	}
	if ps := c.Query("pageSize"); ps != "" {
		if v, err := strconv.Atoi(ps); err == nil && v > 0 {
			pageSize = v
		}
	}

	list, total, err := h.pointsSvc.GetTransactionsPage(c.Request.Context(), childID, page, pageSize, transType)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, PointsPageResponse{
		List:     list,
		Total:    total,
		Page:     page,
		PageSize: pageSize,
		HasMore:  int64(page*pageSize) < total,
	})
}

// Redeem 兑换商品（POST /children/:id/points/redeem）
func (h *ChildPointsHandler) Redeem(c *gin.Context) {
	childIDStr := c.Param("id")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	var req struct {
		ProductID int64  `json:"productId" binding:"required"`
		Cost      int    `json:"cost" binding:"required"`
		Remark    string `json:"remark"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	remaining, err := h.pointsSvc.Redeem(c.Request.Context(), childID, req.Cost, req.Remark)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, gin.H{
		"success":         true,
		"remainingPoints": remaining,
	})
}

// AddPoints 增加积分（管理员接口）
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

// UsePoints 使用积分（管理员接口）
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

// GetProducts 获取商品列表（GET /points/products）
func (h *ChildPointsHandler) GetProducts(c *gin.Context) {
	Success(c, gin.H{
		"list": MOCK_PRODUCTS,
	})
}

// _ 防止 unused 警告
var _ = entity.JSONB{}
