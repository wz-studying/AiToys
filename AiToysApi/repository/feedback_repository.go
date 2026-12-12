package repository

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// FeedbackRepository 用户反馈表数据库操作
type FeedbackRepository struct {
	db *gorm.DB
}

// NewFeedbackRepository 创建反馈仓储实例
func NewFeedbackRepository(db *gorm.DB) *FeedbackRepository {
	return &FeedbackRepository{db: db}
}

// Create 写入一条反馈
func (r *FeedbackRepository) Create(ctx context.Context, fb *entity.FeedbackDOEntity) error {
	now := time.Now()
	fb.CreatedAt = now
	fb.UpdatedAt = now

	return r.db.WithContext(ctx).
		Raw(
			`INSERT INTO feedback
				(user_id, type, content, contact, source, client_ip, user_agent,
				 device_sn, app_version, status, remark,
				 created_at, updated_at, deleted_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			 RETURNING id`,
			fb.UserID, string(fb.Type), fb.Content, fb.Contact, string(fb.Source),
			fb.ClientIP, fb.UserAgent, fb.DeviceSN, fb.AppVersion,
			fb.Status, fb.Remark, fb.CreatedAt, fb.UpdatedAt, fb.DeletedAt,
		).
		Scan(&fb.ID).Error
}

// GetByID 根据 ID 查询反馈
func (r *FeedbackRepository) GetByID(ctx context.Context, id int64) (*entity.FeedbackDOEntity, error) {
	var fb entity.FeedbackDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&fb).Error
	if err != nil {
		return nil, err
	}
	return &fb, nil
}

// ErrFeedbackNotFound 反馈不存在
var ErrFeedbackNotFound = errors.New("feedback not found")
