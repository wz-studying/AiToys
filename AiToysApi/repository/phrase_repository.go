package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// EncouragementPhraseRepository 激励语库表数据库操作
type EncouragementPhraseRepository struct {
	db *gorm.DB
}

// NewEncouragementPhraseRepository 创建激励语Repository实例
func NewEncouragementPhraseRepository(db *gorm.DB) *EncouragementPhraseRepository {
	return &EncouragementPhraseRepository{db: db}
}

// Create 创建激励语
func (r *EncouragementPhraseRepository) Create(ctx context.Context, phrase *entity.EncouragementPhraseDOEntity) error {
	now := time.Now()
	phrase.CreatedAt = now
	phrase.UpdatedAt = now
	return r.db.WithContext(ctx).Create(phrase).Error
}

// GetByID 根据ID查询
func (r *EncouragementPhraseRepository) GetByID(ctx context.Context, id int64) (*entity.EncouragementPhraseDOEntity, error) {
	var phrase entity.EncouragementPhraseDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&phrase).Error
	if err != nil {
		return nil, err
	}
	return &phrase, nil
}

// GetByCategory 获取分类下的激励语
func (r *EncouragementPhraseRepository) GetByCategory(ctx context.Context, category entity.PhraseCategory) ([]*entity.EncouragementPhraseDOEntity, error) {
	var phrases []*entity.EncouragementPhraseDOEntity
	err := r.db.WithContext(ctx).
		Where("category = ? AND status = ? AND deleted_at IS NULL", category, entity.PhraseStatusEnabled).
		Order("weight DESC, RANDOM()").
		Find(&phrases).Error
	if err != nil {
		return nil, err
	}
	return phrases, nil
}

// GetByEmotionType 获取适用于特定情绪的激励语
func (r *EncouragementPhraseRepository) GetByEmotionType(ctx context.Context, emotionType int) ([]*entity.EncouragementPhraseDOEntity, error) {
	var phrases []*entity.EncouragementPhraseDOEntity
	err := r.db.WithContext(ctx).
		Where("(emotion_type = ? OR emotion_type IS NULL) AND status = ? AND deleted_at IS NULL", emotionType, entity.PhraseStatusEnabled).
		Order("weight DESC, RANDOM()").
		Find(&phrases).Error
	if err != nil {
		return nil, err
	}
	return phrases, nil
}

// GetRandom 获取随机激励语
func (r *EncouragementPhraseRepository) GetRandom(ctx context.Context, category entity.PhraseCategory, emotionType *int, limit int) ([]*entity.EncouragementPhraseDOEntity, error) {
	var phrases []*entity.EncouragementPhraseDOEntity
	query := r.db.WithContext(ctx).
		Where("status = ? AND deleted_at IS NULL", entity.PhraseStatusEnabled)

	if category != "" {
		query = query.Where("category = ?", category)
	}
	if emotionType != nil {
		query = query.Where("emotion_type = ? OR emotion_type IS NULL", *emotionType)
	}

	err := query.Order("weight DESC, RANDOM()").Limit(limit).Find(&phrases).Error
	if err != nil {
		return nil, err
	}
	return phrases, nil
}

// Update 更新
func (r *EncouragementPhraseRepository) Update(ctx context.Context, phrase *entity.EncouragementPhraseDOEntity) error {
	phrase.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", phrase.ID).
		Updates(phrase).Error
}

// Delete 软删除
func (r *EncouragementPhraseRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.EncouragementPhraseDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// PhraseListQuery 查询条件
type PhraseListQuery struct {
	Category    string
	EmotionType *int
	Status      *int
	Offset      int
	Limit       int
}

// List 查询列表
func (r *EncouragementPhraseRepository) List(ctx context.Context, query *PhraseListQuery) ([]*entity.EncouragementPhraseDOEntity, int64, error) {
	var phrases []*entity.EncouragementPhraseDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.EncouragementPhraseDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.Category != "" {
			db = db.Where("category = ?", query.Category)
		}
		if query.EmotionType != nil {
			db = db.Where("emotion_type = ?", *query.EmotionType)
		}
		if query.Status != nil {
			db = db.Where("status = ?", *query.Status)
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

	db = db.Order("weight DESC, created_at DESC")

	err = db.Find(&phrases).Error
	if err != nil {
		return nil, 0, err
	}

	return phrases, total, nil
}

// DeviceInteractionLogRepository 设备交互日志表数据库操作
type DeviceInteractionLogRepository struct {
	db *gorm.DB
}

// NewDeviceInteractionLogRepository 创建设备交互日志Repository实例
func NewDeviceInteractionLogRepository(db *gorm.DB) *DeviceInteractionLogRepository {
	return &DeviceInteractionLogRepository{db: db}
}

// Create 创建交互日志
func (r *DeviceInteractionLogRepository) Create(ctx context.Context, log *entity.DeviceInteractionLogDOEntity) error {
	log.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(log).Error
}

// BatchCreate 批量创建
func (r *DeviceInteractionLogRepository) BatchCreate(ctx context.Context, logs []*entity.DeviceInteractionLogDOEntity) error {
	if len(logs) == 0 {
		return nil
	}
	now := time.Now()
	for _, log := range logs {
		log.CreatedAt = now
	}
	return r.db.WithContext(ctx).CreateInBatches(logs, 100).Error
}

// GetByDeviceID 获取设备的交互日志
func (r *DeviceInteractionLogRepository) GetByDeviceID(ctx context.Context, deviceID int64, limit int) ([]*entity.DeviceInteractionLogDOEntity, error) {
	var logs []*entity.DeviceInteractionLogDOEntity
	query := r.db.WithContext(ctx).
		Where("device_id = ? AND deleted_at IS NULL", deviceID).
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

// GetByChildID 获取儿童的交互日志
func (r *DeviceInteractionLogRepository) GetByChildID(ctx context.Context, childID int64, limit int) ([]*entity.DeviceInteractionLogDOEntity, error) {
	var logs []*entity.DeviceInteractionLogDOEntity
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

// Delete 软删除
func (r *DeviceInteractionLogRepository) Delete(ctx context.Context, id int64) error {
	return r.db.WithContext(ctx).
		Model(&entity.DeviceInteractionLogDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Update("deleted_at", time.Now()).Error
}

// InteractionListQuery 查询条件
type InteractionListQuery struct {
	DeviceID        *int64
	ChildID         *int64
	InteractionType *string
	Action          *string
	SessionID       *int64
	StartTime       *time.Time
	EndTime         *time.Time
	Offset          int
	Limit           int
}

// List 查询列表
func (r *DeviceInteractionLogRepository) List(ctx context.Context, query *InteractionListQuery) ([]*entity.DeviceInteractionLogDOEntity, int64, error) {
	var logs []*entity.DeviceInteractionLogDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.DeviceInteractionLogDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.DeviceID != nil {
			db = db.Where("device_id = ?", *query.DeviceID)
		}
		if query.ChildID != nil {
			db = db.Where("child_id = ?", *query.ChildID)
		}
		if query.InteractionType != nil {
			db = db.Where("interaction_type = ?", *query.InteractionType)
		}
		if query.Action != nil {
			db = db.Where("action = ?", *query.Action)
		}
		if query.SessionID != nil {
			db = db.Where("session_id = ?", *query.SessionID)
		}
		if query.StartTime != nil {
			db = db.Where("created_at >= ?", *query.StartTime)
		}
		if query.EndTime != nil {
			db = db.Where("created_at <= ?", *query.EndTime)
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
