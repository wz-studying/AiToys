package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// ChatSessionRepository AI对话会话表数据库操作
type ChatSessionRepository struct {
	db *gorm.DB
}

// NewChatSessionRepository 创建会话Repository实例
func NewChatSessionRepository(db *gorm.DB) *ChatSessionRepository {
	return &ChatSessionRepository{db: db}
}

// Create 创建会话
func (r *ChatSessionRepository) Create(ctx context.Context, session *entity.ChatSessionDOEntity) error {
	now := time.Now()
	session.CreatedAt = now
	session.UpdatedAt = now
	return r.db.WithContext(ctx).Create(session).Error
}

// GetByID 根据ID查询会话
func (r *ChatSessionRepository) GetByID(ctx context.Context, id int64) (*entity.ChatSessionDOEntity, error) {
	var session entity.ChatSessionDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&session).Error
	if err != nil {
		return nil, err
	}
	return &session, nil
}

// GetByChildID 根据儿童ID查询会话列表
func (r *ChatSessionRepository) GetByChildID(ctx context.Context, childID int64, limit int) ([]*entity.ChatSessionDOEntity, error) {
	var sessions []*entity.ChatSessionDOEntity
	query := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Order("created_at DESC")

	if limit > 0 {
		query = query.Limit(limit)
	}

	err := query.Find(&sessions).Error
	if err != nil {
		return nil, err
	}
	return sessions, nil
}

// Update 更新会话
func (r *ChatSessionRepository) Update(ctx context.Context, session *entity.ChatSessionDOEntity) error {
	session.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", session.ID).
		Updates(session).Error
}

// EndSession 结束会话
func (r *ChatSessionRepository) EndSession(ctx context.Context, id int64) error {
	now := time.Now()
	return r.db.WithContext(ctx).
		Model(&entity.ChatSessionDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(map[string]interface{}{
			"ended_at":   now,
			"updated_at": now,
		}).Error
}

// Delete 软删除会话
func (r *ChatSessionRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChatSessionDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// List 查询会话列表
func (r *ChatSessionRepository) List(ctx context.Context, query *ChatSessionListQuery) ([]*entity.ChatSessionDOEntity, int64, error) {
	var sessions []*entity.ChatSessionDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.ChatSessionDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.DeviceID != nil {
			db = db.Where("device_id = ?", *query.DeviceID)
		}
		if query.ChildID != nil {
			db = db.Where("child_id = ?", *query.ChildID)
		}
		if query.Title != "" {
			db = db.Where("title LIKE ?", "%"+query.Title+"%")
		}
	}

	err := db.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	if query != nil && query.Offset > 0 {
		db = db.Offset(query.Offset)
	}
	if query != nil && query.Limit > 0 {
		db = db.Limit(query.Limit)
	} else {
		db = db.Limit(20)
	}

	db = db.Order("created_at DESC")

	err = db.Find(&sessions).Error
	if err != nil {
		return nil, 0, err
	}

	return sessions, total, nil
}

// CountByChildID 统计儿童的会话数量
func (r *ChatSessionRepository) CountByChildID(ctx context.Context, childID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.ChatSessionDOEntity{}).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Count(&count).Error
	return count, err
}

// ChatSessionListQuery 会话列表查询条件
type ChatSessionListQuery struct {
	DeviceID  *int64
	ChildID   *int64
	Title     string
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}
