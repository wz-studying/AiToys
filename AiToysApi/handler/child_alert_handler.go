package handler

import (
	"strconv"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// ChildAlertHandler 预警HTTP处理器
type ChildAlertHandler struct {
	alertSvc *service.ChildAlertService
}

// NewChildAlertHandler 创建预警Handler
func NewChildAlertHandler(alertSvc *service.ChildAlertService) *ChildAlertHandler {
	return &ChildAlertHandler{alertSvc: alertSvc}
}

// CreateAlert 创建预警
func (h *ChildAlertHandler) CreateAlert(c *gin.Context) {
	var req service.AlertCreateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	alert, err := h.alertSvc.CreateAlert(c.Request.Context(), &req)
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, alert)
}

// GetAlert 获取预警
func (h *ChildAlertHandler) GetAlert(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	alert, err := h.alertSvc.GetAlert(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "预警不存在")
		return
	}

	Success(c, alert)
}

// GetChildAlerts 获取儿童预警
func (h *ChildAlertHandler) GetChildAlerts(c *gin.Context) {
	childIDStr := c.Param("childId")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	limit := parseLimit(c, 30)

	alerts, err := h.alertSvc.GetChildAlerts(c.Request.Context(), childID, limit)
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, alerts)
}

// GetUnreadAlerts 获取未读预警
func (h *ChildAlertHandler) GetUnreadAlerts(c *gin.Context) {
	childIDStr := c.Param("childId")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	alerts, err := h.alertSvc.GetUnreadAlerts(c.Request.Context(), childID)
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, alerts)
}

// UpdateAlert 更新预警
func (h *ChildAlertHandler) UpdateAlert(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req service.AlertUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	req.OperatorID = GetOperatorID(c)

	if err := h.alertSvc.UpdateAlert(c.Request.Context(), &req); err != nil {
		failService(c, err)
		return
	}

	Success(c, nil)
}

// MarkAsRead 标记已读
func (h *ChildAlertHandler) MarkAsRead(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	if err := h.alertSvc.MarkAsRead(c.Request.Context(), id); err != nil {
		failService(c, err)
		return
	}

	Success(c, nil)
}

// MarkAsHandled 标记已处理
func (h *ChildAlertHandler) MarkAsHandled(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req struct {
		Remark string `json:"remark"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	// 处理人取当前登录用户，不采信请求体
	handlerID := GetOperatorID(c)
	if err := h.alertSvc.MarkAsHandled(c.Request.Context(), id, handlerID, req.Remark); err != nil {
		failService(c, err)
		return
	}

	Success(c, nil)
}

// DeleteAlert 删除预警
func (h *ChildAlertHandler) DeleteAlert(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.alertSvc.DeleteAlert(c.Request.Context(), id, operatorID); err != nil {
		failService(c, err)
		return
	}

	Success(c, nil)
}

// ListAlerts 预警列表
func (h *ChildAlertHandler) ListAlerts(c *gin.Context) {
	var req service.AlertListReq
	if err := c.ShouldBindQuery(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	if req.Limit <= 0 {
		req.Limit = defaultPageSize()
	}
	if req.Limit > listMaxPageSize() {
		req.Limit = listMaxPageSize()
	}

	if levelStr := c.Query("alertLevel"); levelStr != "" {
		var level int
		if _, err := scanInt(levelStr, &level); err == nil {
			l := entity.AlertLevel(level)
			req.AlertLevel = &l
		}
	}

	resp, err := h.alertSvc.ListAlerts(c.Request.Context(), &req)
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, ListResp{
		List:  resp.List,
		Total: resp.Total,
	})
}

// CountUnreadAlerts 统计未读数量
func (h *ChildAlertHandler) CountUnreadAlerts(c *gin.Context) {
	childIDStr := c.Param("childId")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	count, err := h.alertSvc.CountUnreadAlerts(c.Request.Context(), childID)
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, map[string]interface{}{"count": count})
}
