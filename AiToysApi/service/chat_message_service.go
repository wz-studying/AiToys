package service

import (
	"context"
	"errors"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// ChatMessageService 对话消息业务逻辑
type ChatMessageService struct {
	messageRepo *repository.ChatMessageRepository
}

// NewChatMessageService 创建消息Service实例
func NewChatMessageService(messageRepo *repository.ChatMessageRepository) *ChatMessageService {
	return &ChatMessageService{messageRepo: messageRepo}
}

// SendMessage 发送消息
func (s *ChatMessageService) SendMessage(ctx context.Context, req *MessageCreateReq) (*entity.ChatMessageDOEntity, error) {
	if req.SessionID <= 0 {
		return nil, errors.New("会话ID不能为空")
	}
	if req.Content == "" {
		return nil, errors.New("消息内容不能为空")
	}
	if req.Role == "" {
		return nil, errors.New("消息角色不能为空")
	}

	msg := &entity.ChatMessageDOEntity{
		SessionID:     req.SessionID,
		Role:          req.Role,
		Content:       req.Content,
		AudioURL:      req.AudioURL,
		AudioDuration: req.AudioDuration,
	}
	msg.CreatedBy = &req.OperatorID

	if err := s.messageRepo.Create(ctx, msg); err != nil {
		return nil, err
	}

	return msg, nil
}

// BatchSendMessages 批量发送消息
func (s *ChatMessageService) BatchSendMessages(ctx context.Context, messages []*entity.ChatMessageDOEntity) error {
	if len(messages) == 0 {
		return errors.New("消息列表不能为空")
	}
	if len(messages) > 100 {
		return errors.New("单次批量发送不能超过100条")
	}

	for _, msg := range messages {
		if msg.SessionID <= 0 {
			return errors.New("会话ID不能为空")
		}
		if msg.Content == "" {
			return errors.New("消息内容不能为空")
		}
	}

	return s.messageRepo.BatchCreate(ctx, messages)
}

// GetMessage 获取消息
func (s *ChatMessageService) GetMessage(ctx context.Context, id int64) (*entity.ChatMessageDOEntity, error) {
	return s.messageRepo.GetByID(ctx, id)
}

// GetSessionMessages 获取会话消息
func (s *ChatMessageService) GetSessionMessages(ctx context.Context, sessionID int64, limit, offset int) ([]*entity.ChatMessageDOEntity, error) {
	return s.messageRepo.GetBySessionID(ctx, sessionID, limit, offset)
}

// GetRecentMessages 获取最近消息
func (s *ChatMessageService) GetRecentMessages(ctx context.Context, sessionID int64, limit int) ([]*entity.ChatMessageDOEntity, error) {
	return s.messageRepo.GetRecentMessages(ctx, sessionID, limit)
}

// UpdateMessage 更新消息
func (s *ChatMessageService) UpdateMessage(ctx context.Context, req *MessageUpdateReq) error {
	msg, err := s.messageRepo.GetByID(ctx, req.ID)
	if err != nil {
		return errors.New("消息不存在")
	}

	if req.Content != nil {
		msg.Content = *req.Content
	}
	if req.AudioURL != nil {
		msg.AudioURL = req.AudioURL
	}
	if req.AudioDuration != nil {
		msg.AudioDuration = req.AudioDuration
	}

	msg.UpdatedBy = &req.OperatorID
	return s.messageRepo.Update(ctx, msg)
}

// DeleteMessage 删除消息
func (s *ChatMessageService) DeleteMessage(ctx context.Context, id, operatorID int64) error {
	_, err := s.messageRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("消息不存在")
	}
	return s.messageRepo.Delete(ctx, id, &operatorID)
}

// DeleteSessionMessages 删除会话的所有消息
func (s *ChatMessageService) DeleteSessionMessages(ctx context.Context, sessionID, operatorID int64) error {
	return s.messageRepo.DeleteBySessionID(ctx, sessionID, &operatorID)
}

// MessageCreateReq 消息创建请求
type MessageCreateReq struct {
	SessionID     int64              `json:"sessionId" binding:"required"`
	Role          entity.MessageRole `json:"role" binding:"required"`
	Content       string             `json:"content" binding:"required"`
	AudioURL      *string            `json:"audioUrl,omitempty"`
	AudioDuration *int               `json:"audioDuration,omitempty"`
	OperatorID    int64
}

// MessageUpdateReq 消息更新请求
type MessageUpdateReq struct {
	ID            int64
	Content       *string `json:"content,omitempty"`
	AudioURL      *string `json:"audioUrl,omitempty"`
	AudioDuration *int    `json:"audioDuration,omitempty"`
	OperatorID    int64
}
