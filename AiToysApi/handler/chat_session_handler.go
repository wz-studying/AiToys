package handler

import (
	"strconv"

	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// ChatSessionHandler 会话HTTP处理器
type ChatSessionHandler struct {
	sessionSvc *service.ChatSessionService
}

// NewChatSessionHandler 创建会话Handler
func NewChatSessionHandler(sessionSvc *service.ChatSessionService) *ChatSessionHandler {
	return &ChatSessionHandler{sessionSvc: sessionSvc}
}

// CreateSession 创建会话
func (h *ChatSessionHandler) CreateSession(c *gin.Context) {
	var req service.SessionCreateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	session, err := h.sessionSvc.CreateSession(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, session)
}

// GetSession 获取会话
func (h *ChatSessionHandler) GetSession(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	session, err := h.sessionSvc.GetSession(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "会话不存在")
		return
	}

	Success(c, session)
}

// GetChildSessions 获取儿童会话列表
func (h *ChatSessionHandler) GetChildSessions(c *gin.Context) {
	childIDStr := c.Param("childId")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	limit := 20
	if limitStr := c.Query("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			limit = l
		}
	}

	sessions, err := h.sessionSvc.GetChildSessions(c.Request.Context(), childID, limit)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, sessions)
}

// UpdateSession 更新会话
func (h *ChatSessionHandler) UpdateSession(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req service.SessionUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	req.OperatorID = GetOperatorID(c)

	if err := h.sessionSvc.UpdateSession(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// EndSession 结束会话
func (h *ChatSessionHandler) EndSession(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	if err := h.sessionSvc.EndSession(c.Request.Context(), id); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// DeleteSession 删除会话
func (h *ChatSessionHandler) DeleteSession(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.sessionSvc.DeleteSession(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// ListSessions 会话列表
func (h *ChatSessionHandler) ListSessions(c *gin.Context) {
	var req service.SessionListReq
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

	resp, err := h.sessionSvc.ListSessions(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, ListResp{
		List:  resp.List,
		Total: resp.Total,
	})
}