package handler

import (
	"strconv"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// ChatMessageHandler 消息HTTP处理器
type ChatMessageHandler struct {
	messageSvc *service.ChatMessageService
}

// NewChatMessageHandler 创建消息Handler
func NewChatMessageHandler(messageSvc *service.ChatMessageService) *ChatMessageHandler {
	return &ChatMessageHandler{messageSvc: messageSvc}
}

// SendMessage 发送消息
func (h *ChatMessageHandler) SendMessage(c *gin.Context) {
	var req service.MessageCreateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	msg, err := h.messageSvc.SendMessage(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, msg)
}

// BatchSendMessages 批量发送消息
func (h *ChatMessageHandler) BatchSendMessages(c *gin.Context) {
	var req struct {
		Messages []*entity.ChatMessageDOEntity `json:"messages" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	operatorID := GetOperatorID(c)
	for _, msg := range req.Messages {
		msg.CreatedBy = &operatorID
	}

	if err := h.messageSvc.BatchSendMessages(c.Request.Context(), req.Messages); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// GetMessage 获取消息
func (h *ChatMessageHandler) GetMessage(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	msg, err := h.messageSvc.GetMessage(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "消息不存在")
		return
	}

	Success(c, msg)
}

// GetSessionMessages 获取会话消息
func (h *ChatMessageHandler) GetSessionMessages(c *gin.Context) {
	sessionIDStr := c.Param("sessionId")
	sessionID, err := strconv.ParseInt(sessionIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "会话ID格式错误")
		return
	}

	limit := 50
	offset := 0
	if limitStr := c.Query("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 {
			limit = l
		}
	}
	if offsetStr := c.Query("offset"); offsetStr != "" {
		if o, err := strconv.Atoi(offsetStr); err == nil && o >= 0 {
			offset = o
		}
	}

	messages, err := h.messageSvc.GetSessionMessages(c.Request.Context(), sessionID, limit, offset)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, messages)
}

// UpdateMessage 更新消息
func (h *ChatMessageHandler) UpdateMessage(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req service.MessageUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	req.OperatorID = GetOperatorID(c)

	if err := h.messageSvc.UpdateMessage(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// DeleteMessage 删除消息
func (h *ChatMessageHandler) DeleteMessage(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.messageSvc.DeleteMessage(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}