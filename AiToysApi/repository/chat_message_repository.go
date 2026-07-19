package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// ChatMessageRepository 对话消息表数据库操作
type ChatMessageRepository struct {
	db *gorm.DB
}

// NewChatMessageRepository 创建消息Repository实例
func NewChatMessageRepository(db *gorm.DB) *ChatMessageRepository {
	return &ChatMessageRepository{db: db}
}

// Create 创建消息
func (r *ChatMessageRepository) Create(ctx context.Context, message *entity.ChatMessageDOEntity) error {
	now := time.Now()
	message.CreatedAt = now
	message.UpdatedAt = now
	return r.db.WithContext(ctx).Create(message).Error
}

// BatchCreate 批量创建消息
func (r *ChatMessageRepository) BatchCreate(ctx context.Context, messages []*entity.ChatMessageDOEntity) error {
	if len(messages) == 0 {
		return nil
	}
	now := time.Now()
	for _, msg := range messages {
		msg.CreatedAt = now
		msg.UpdatedAt = now
	}
	return r.db.WithContext(ctx).CreateInBatches(messages, 100).Error
}

// GetByID 根据ID查询消息
func (r *ChatMessageRepository) GetByID(ctx context.Context, id int64) (*entity.ChatMessageDOEntity, error) {
	var message entity.ChatMessageDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&message).Error
	if err != nil {
		return nil, err
	}
	return &message, nil
}

// GetBySessionID 根据会话ID查询消息列表
func (r *ChatMessageRepository) GetBySessionID(ctx context.Context, sessionID int64, limit, offset int) ([]*entity.ChatMessageDOEntity, error) {
	var messages []*entity.ChatMessageDOEntity
	query := r.db.WithContext(ctx).
		Where("session_id = ? AND deleted_at IS NULL", sessionID).
		Order("created_at ASC")

	if limit > 0 {
		query = query.Limit(limit)
	}
	if offset > 0 {
		query = query.Offset(offset)
	}

	err := query.Find(&messages).Error
	if err != nil {
		return nil, err
	}
	return messages, nil
}

// GetRecentMessages 获取最近的消息
func (r *ChatMessageRepository) GetRecentMessages(ctx context.Context, sessionID int64, limit int) ([]*entity.ChatMessageDOEntity, error) {
	var messages []*entity.ChatMessageDOEntity
	query := r.db.WithContext(ctx).
		Where("session_id = ? AND deleted_at IS NULL", sessionID).
		Order("created_at DESC")

	if limit > 0 {
		query = query.Limit(limit)
	}

	err := query.Find(&messages).Error
	if err != nil {
		return nil, err
	}
	return messages, nil
}

// Update 更新消息
func (r *ChatMessageRepository) Update(ctx context.Context, message *entity.ChatMessageDOEntity) error {
	message.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", message.ID).
		Updates(message).Error
}

// Delete 软删除消息
func (r *ChatMessageRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChatMessageDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// DeleteBySessionID 软删除会话的所有消息
func (r *ChatMessageRepository) DeleteBySessionID(ctx context.Context, sessionID int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChatMessageDOEntity{}).
		Where("session_id = ? AND deleted_at IS NULL", sessionID).
		Updates(updates).Error
}

// CountBySessionID 统计会话的消息数量
func (r *ChatMessageRepository) CountBySessionID(ctx context.Context, sessionID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.ChatMessageDOEntity{}).
		Where("session_id = ? AND deleted_at IS NULL", sessionID).
		Count(&count).Error
	return count, err
}

// ChatMessageListQuery 消息列表查询条件
type ChatMessageListQuery struct {
	SessionID *int64
	Role      *entity.MessageRole
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}
