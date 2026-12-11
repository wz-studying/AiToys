package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// ChildInfoRepository 儿童信息表数据库操作
type ChildInfoRepository struct {
	db *gorm.DB
}

// NewChildInfoRepository 创建儿童信息Repository实例
func NewChildInfoRepository(db *gorm.DB) *ChildInfoRepository {
	return &ChildInfoRepository{db: db}
}

// Create 创建儿童信息
func (r *ChildInfoRepository) Create(ctx context.Context, child *entity.ChildInfoDOEntity) error {
	now := time.Now()
	child.CreatedAt = now
	child.UpdatedAt = now

	// 未指定状态时归一为「正常」（否则会违反 chk_child_status 检查约束）
	if child.Status == 0 {
		child.Status = entity.ChildStatusNormal
	}

	// emotion_alert_enabled 在 schema 中为 SMALLINT(0/1)（历史遗留），
	// pgx 无法直接编码 Go 的 bool 到 OID 21 (int2)，需要显式转为 int(0/1)
	emotionAlertInt := 0
	if child.EmotionAlertEnabled {
		emotionAlertInt = 1
	}

	// 使用 RETURNING id 把数据库生成的主键回填到 child.ID
	return r.db.WithContext(ctx).
		Raw(
			`INSERT INTO child_info
				(user_id, child_name, birth_date, gender, avatar, personality,
				 preferred_voice, wake_word, emotion_alert_enabled, status, ext_data,
				 created_by, updated_by, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			 RETURNING id`,
			child.UserID, child.ChildName, child.BirthDate, child.Gender, child.Avatar,
			child.Personality, child.PreferredVoice, child.WakeWord, emotionAlertInt,
			child.Status, child.ExtData, child.CreatedBy, child.UpdatedBy,
			child.CreatedAt, child.UpdatedAt,
		).
		Scan(&child.ID).Error
}

// GetByID 根据ID查询儿童信息
func (r *ChildInfoRepository) GetByID(ctx context.Context, id int64) (*entity.ChildInfoDOEntity, error) {
	var child entity.ChildInfoDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&child).Error
	if err != nil {
		return nil, err
	}
	return &child, nil
}

// GetByUserID 根据家长ID查询所有儿童
func (r *ChildInfoRepository) GetByUserID(ctx context.Context, userID int64) ([]*entity.ChildInfoDOEntity, error) {
	var children []*entity.ChildInfoDOEntity
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		Order("created_at DESC").
		Find(&children).Error
	if err != nil {
		return nil, err
	}
	return children, nil
}

// Update 更新儿童信息
func (r *ChildInfoRepository) Update(ctx context.Context, child *entity.ChildInfoDOEntity) error {
	child.UpdatedAt = time.Now()

	// 使用 map 构造更新值，避免 bool → smallint 编码失败
	updates := map[string]interface{}{
		"user_id":               child.UserID,
		"child_name":            child.ChildName,
		"birth_date":            child.BirthDate,
		"gender":                child.Gender,
		"avatar":                child.Avatar,
		"personality":           child.Personality,
		"preferred_voice":       child.PreferredVoice,
		"wake_word":             child.WakeWord,
		"emotion_alert_enabled": boolToInt(child.EmotionAlertEnabled),
		"status":                child.Status,
		"ext_data":              child.ExtData,
		"updated_by":            child.UpdatedBy,
		"updated_at":            child.UpdatedAt,
	}

	return r.db.WithContext(ctx).
		Model(&entity.ChildInfoDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", child.ID).
		Updates(updates).Error
}

// boolToInt 将 bool 转为 int，兼容 smallint 字段
func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}

// Delete 软删除儿童信息
func (r *ChildInfoRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChildInfoDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// List 查询儿童列表
func (r *ChildInfoRepository) List(ctx context.Context, query *ChildInfoListQuery) ([]*entity.ChildInfoDOEntity, int64, error) {
	var children []*entity.ChildInfoDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.ChildInfoDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.UserID != nil {
			db = db.Where("user_id = ?", *query.UserID)
		}
		if query.ChildName != "" {
			db = db.Where("child_name LIKE ?", "%"+query.ChildName+"%")
		}
		if query.Status != nil {
			db = db.Where("status = ?", *query.Status)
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

	err = db.Find(&children).Error
	if err != nil {
		return nil, 0, err
	}

	return children, total, nil
}

// ListByUserID 根据用户ID查询儿童列表
func (r *ChildInfoRepository) ListByUserID(ctx context.Context, userID int64) ([]*entity.ChildInfoDOEntity, int64, error) {
	return r.List(ctx, &ChildInfoListQuery{UserID: &userID})
}

// CountByUserID 统计家长的儿童数量
func (r *ChildInfoRepository) CountByUserID(ctx context.Context, userID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.ChildInfoDOEntity{}).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		Count(&count).Error
	return count, err
}

// ChildInfoListQuery 儿童列表查询条件
type ChildInfoListQuery struct {
	UserID    *int64
	ChildName string
	Status    *entity.ChildStatus
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}
