package handler

import (
	"strings"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// FeedbackHandler 反馈 HTTP 处理器
type FeedbackHandler struct {
	feedbackSvc *service.FeedbackService
}

// NewFeedbackHandler 创建反馈 Handler 实例
func NewFeedbackHandler(feedbackSvc *service.FeedbackService) *FeedbackHandler {
	return &FeedbackHandler{feedbackSvc: feedbackSvc}
}

// Submit POST /api/v1/feedback
// body: { content: string, contact?: string, type?: string }
func (h *FeedbackHandler) Submit(c *gin.Context) {
	var req struct {
		Content string `json:"content"`
		Contact string `json:"contact"`
		Type    string `json:"type"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	svcReq := &service.FeedbackSubmitReq{
		Content: req.Content,
		Contact: req.Contact,
		Type:    entity.FeedbackType(strings.TrimSpace(req.Type)),
		Source:  entity.FeedbackSourceApp,
	}

	if uid := GetOperatorID(c); uid > 0 {
		svcReq.UserID = &uid
	}

	result, err := h.feedbackSvc.SubmitFeedback(c.Request.Context(), svcReq)
	if err != nil {
		Fail(c, 40001, err.Error())
		return
	}

	Success(c, result)
}
