package service

import (
	"context"
	"errors"
	"strings"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// FeedbackService 用户反馈业务逻辑
type FeedbackService struct {
	feedbackRepo *repository.FeedbackRepository
}

// NewFeedbackService 创建反馈服务实例
func NewFeedbackService(feedbackRepo *repository.FeedbackRepository) *FeedbackService {
	return &FeedbackService{feedbackRepo: feedbackRepo}
}

// 反馈内容长度上下限
const (
	feedbackContentMinLen = 5
	feedbackContentMaxLen = 2000
	feedbackContactMaxLen = 100
)

// FeedbackSubmitReq 提交反馈请求
type FeedbackSubmitReq struct {
	Content string
	Contact string
	Type    entity.FeedbackType
	UserID  *int64
	Source  entity.FeedbackSource
}

// FeedbackSubmitResult 提交反馈响应
type FeedbackSubmitResult struct {
	ID        int64                 `json:"id"`
	Status    entity.FeedbackStatus `json:"status"`
	Type      entity.FeedbackType   `json:"type"`
	CreatedAt string                `json:"createdAt"`
}

// SubmitFeedback 提交一条用户反馈
func (s *FeedbackService) SubmitFeedback(ctx context.Context, req *FeedbackSubmitReq) (*FeedbackSubmitResult, error) {
	if req == nil {
		return nil, errors.New("请求不能为空")
	}
	content := strings.TrimSpace(req.Content)
	if content == "" {
		return nil, errors.New("反馈内容不能为空")
	}
	if n := utf8Len(content); n < feedbackContentMinLen {
		return nil, errors.New("反馈内容至少 5 个字符")
	} else if n > feedbackContentMaxLen {
		return nil, errors.New("反馈内容不能超过 2000 个字符")
	}

	contact := strings.TrimSpace(req.Contact)
	if contact != "" {
		if len(contact) > feedbackContactMaxLen {
			return nil, errors.New("联系方式长度不能超过 100 个字符")
		}
		if !looksLikeContact(contact) {
			return nil, errors.New("联系方式格式不正确（仅接受手机号或邮箱）")
		}
	}

	feedbackType := req.Type
	if feedbackType == "" {
		feedbackType = entity.FeedbackTypeOther
	}
	if !feedbackType.IsValid() {
		return nil, errors.New("反馈类型不正确")
	}

	source := req.Source
	if source == "" {
		source = entity.FeedbackSourceApp
	}
	if !source.IsValid() {
		return nil, errors.New("反馈来源不正确")
	}

	fb := &entity.FeedbackDOEntity{
		UserID:  req.UserID,
		Type:    feedbackType,
		Content: content,
		Status:  entity.FeedbackStatusPending,
		Source:  source,
	}
	if contact != "" {
		fb.Contact = &contact
	}

	if err := s.feedbackRepo.Create(ctx, fb); err != nil {
		return nil, err
	}

	return &FeedbackSubmitResult{
		ID:        fb.ID,
		Status:    fb.Status,
		Type:      fb.Type,
		CreatedAt: fb.CreatedAt.UTC().Format("2006-01-02T15:04:05Z"),
	}, nil
}

// utf8Len 统计字符串的 rune 数量
func utf8Len(s string) int {
	n := 0
	for range s {
		n++
	}
	return n
}

// looksLikeContact 校验联系方式是否像手机号或邮箱（宽松校验）
func looksLikeContact(s string) bool {
	if strings.Contains(s, "@") {
		// 邮箱：必须包含 @ 且 @ 两侧非空，整体无空白
		at := strings.Index(s, "@")
		if at <= 0 || at >= len(s)-1 {
			return false
		}
		if strings.ContainsAny(s, " \t\r\n") {
			return false
		}
		return true
	}
	// 手机号：纯数字 6~20 位
	if len(s) < 6 || len(s) > 20 {
		return false
	}
	for _, c := range s {
		if c < '0' || c > '9' {
			return false
		}
	}
	return true
}
