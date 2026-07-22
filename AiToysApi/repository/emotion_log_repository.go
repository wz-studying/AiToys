package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// EmotionLogRepository 情绪日记表数据库操作
type EmotionLogRepository struct {
	db *gorm.DB
}

// NewEmotionLogRepository 创建情绪日记Repository实例
func NewEmotionLogRepository(db *gorm.DB) *EmotionLogRepository {
	return &EmotionLogRepository{db: db}
}

// Create 创建情绪日记
func (r *EmotionLogRepository) Create(ctx context.Context, log *entity.EmotionLogDOEntity) error {
	now := time.Now()
	log.CreatedAt = now
	log.UpdatedAt = now
	return r.db.WithContext(ctx).Create(log).Error
}

// GetByID 根据ID查询
func (r *EmotionLogRepository) GetByID(ctx context.Context, id int64) (*entity.EmotionLogDOEntity, error) {
	var log entity.EmotionLogDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&log).Error
	if err != nil {
		return nil, err
	}
	return &log, nil
}

// GetByChildIDAndDate 根据儿童ID和日期查询
func (r *EmotionLogRepository) GetByChildIDAndDate(ctx context.Context, childID int64, date time.Time) (*entity.EmotionLogDOEntity, error) {
	var log entity.EmotionLogDOEntity
	startOfDay := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, date.Location())
	endOfDay := startOfDay.Add(24 * time.Hour)

	err := r.db.WithContext(ctx).
		Where("child_id = ? AND log_date >= ? AND log_date < ? AND deleted_at IS NULL", childID, startOfDay, endOfDay).
		Order("created_at DESC").
		First(&log).Error
	if err != nil {
		return nil, err
	}
	return &log, nil
}

// GetLatest 获取儿童最新一条记录
func (r *EmotionLogRepository) GetLatest(ctx context.Context, childID int64) (*entity.EmotionLogDOEntity, error) {
	var log entity.EmotionLogDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Order("created_at DESC").
		First(&log).Error
	if err != nil {
		return nil, err
	}
	return &log, nil
}

// GetByChildID 获取儿童所有情绪记录
func (r *EmotionLogRepository) GetByChildID(ctx context.Context, childID int64, limit int) ([]*entity.EmotionLogDOEntity, error) {
	var logs []*entity.EmotionLogDOEntity
	query := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Order("created_at DESC")

	if limit > 0 {
		query = query.Limit(limit)
	}

	err := query.Find(&logs).Error
	if err != nil {
		return nil, err
	}
	return logs, nil
}

// GetByDateRange 获取日期范围内的记录
func (r *EmotionLogRepository) GetByDateRange(ctx context.Context, childID int64, start, end time.Time) ([]*entity.EmotionLogDOEntity, error) {
	var logs []*entity.EmotionLogDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND log_date >= ? AND log_date <= ? AND deleted_at IS NULL", childID, start, end).
		Order("log_date DESC, created_at DESC").
		Find(&logs).Error
	if err != nil {
		return nil, err
	}
	return logs, nil
}

// Update 更新
func (r *EmotionLogRepository) Update(ctx context.Context, log *entity.EmotionLogDOEntity) error {
	log.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", log.ID).
		Updates(log).Error
}

// MarkParentViewed 标记家长已查看
func (r *EmotionLogRepository) MarkParentViewed(ctx context.Context, id int64) error {
	return r.db.WithContext(ctx).
		Model(&entity.EmotionLogDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Update("parent_viewed", true).Error
}

// Delete 软删除
func (r *EmotionLogRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.EmotionLogDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// GetUnviewedAlerts 获取未查看的预警
func (r *EmotionLogRepository) GetUnviewedAlerts(ctx context.Context, childID int64) ([]*entity.EmotionLogDOEntity, error) {
	var logs []*entity.EmotionLogDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND has_alert = ? AND parent_viewed = ? AND deleted_at IS NULL", childID, true, false).
		Order("created_at DESC").
		Find(&logs).Error
	if err != nil {
		return nil, err
	}
	return logs, nil
}

// EmotionLogListQuery 查询条件
type EmotionLogListQuery struct {
	ChildID      *int64
	DeviceID     *int64
	EmotionType  *int
	StartDate    *time.Time
	EndDate      *time.Time
	HasAlert     *bool
	ParentViewed *bool
	Offset       int
	Limit        int
	OrderBy      string
	OrderDesc    bool
}

// List 查询列表
func (r *EmotionLogRepository) List(ctx context.Context, query *EmotionLogListQuery) ([]*entity.EmotionLogDOEntity, int64, error) {
	var logs []*entity.EmotionLogDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.EmotionLogDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.ChildID != nil {
			db = db.Where("child_id = ?", *query.ChildID)
		}
		if query.DeviceID != nil {
			db = db.Where("device_id = ?", *query.DeviceID)
		}
		if query.EmotionType != nil {
			db = db.Where("emotion_type = ?", *query.EmotionType)
		}
		if query.StartDate != nil {
			db = db.Where("log_date >= ?", *query.StartDate)
		}
		if query.EndDate != nil {
			db = db.Where("log_date <= ?", *query.EndDate)
		}
		if query.HasAlert != nil {
			db = db.Where("has_alert = ?", *query.HasAlert)
		}
		if query.ParentViewed != nil {
			db = db.Where("parent_viewed = ?", *query.ParentViewed)
		}
	}

	err := db.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	if query != nil {
		if query.Offset > 0 {
			db = db.Offset(query.Offset)
		}
		if query.Limit > 0 {
			db = db.Limit(query.Limit)
		} else {
			db = db.Limit(20)
		}
	}

	db = db.Order("created_at DESC")

	err = db.Find(&logs).Error
	if err != nil {
		return nil, 0, err
	}

	return logs, total, nil
}
