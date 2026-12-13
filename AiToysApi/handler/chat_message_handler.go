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
	aiSvc      *service.ChatAIService
}

// NewChatMessageHandler 创建消息Handler
func NewChatMessageHandler(messageSvc *service.ChatMessageService, aiSvc *service.ChatAIService) *ChatMessageHandler {
	return &ChatMessageHandler{messageSvc: messageSvc, aiSvc: aiSvc}
}

// AIReply AI 回复：服务端组装上下文并生成回复，落库后返回
func (h *ChatMessageHandler) AIReply(c *gin.Context) {
	var req service.ChatAIReplyReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	resp, err := h.aiSvc.Reply(c.Request.Context(), &req, GetOperatorID(c))
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, resp)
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
		failService(c, err)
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
		failService(c, err)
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

	limit := parseLimit(c, 50)
	offset := parseOffset(c)

	messages, err := h.messageSvc.GetSessionMessages(c.Request.Context(), sessionID, limit, offset)
	if err != nil {
		failService(c, err)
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
		failService(c, err)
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
		failService(c, err)
		return
	}

	Success(c, nil)
}
