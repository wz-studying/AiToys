package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// ChildAlertRepository 儿童预警表数据库操作
type ChildAlertRepository struct {
	db *gorm.DB
}

// NewChildAlertRepository 创建儿童预警Repository实例
func NewChildAlertRepository(db *gorm.DB) *ChildAlertRepository {
	return &ChildAlertRepository{db: db}
}

// Create 创建预警记录
func (r *ChildAlertRepository) Create(ctx context.Context, alert *entity.ChildAlertDOEntity) error {
	now := time.Now()
	alert.CreatedAt = now
	alert.UpdatedAt = now
	return r.db.WithContext(ctx).Create(alert).Error
}

// GetByID 根据ID查询预警记录
func (r *ChildAlertRepository) GetByID(ctx context.Context, id int64) (*entity.ChildAlertDOEntity, error) {
	var alert entity.ChildAlertDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&alert).Error
	if err != nil {
		return nil, err
	}
	return &alert, nil
}

// GetByChildID 根据儿童ID查询预警列表
func (r *ChildAlertRepository) GetByChildID(ctx context.Context, childID int64, limit int) ([]*entity.ChildAlertDOEntity, error) {
	var alerts []*entity.ChildAlertDOEntity
	query := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Order("created_at DESC")

	if limit > 0 {
		query = query.Limit(limit)
	}

	err := query.Find(&alerts).Error
	if err != nil {
		return nil, err
	}
	return alerts, nil
}

// GetUnreadByChildID 获取儿童未读预警
func (r *ChildAlertRepository) GetUnreadByChildID(ctx context.Context, childID int64) ([]*entity.ChildAlertDOEntity, error) {
	var alerts []*entity.ChildAlertDOEntity
	// is_read / is_handled 在 schema 中为 BOOLEAN，直接传 bool。
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND is_read = ? AND is_handled = ? AND deleted_at IS NULL", childID, false, false).
		Order("created_at DESC").
		Find(&alerts).Error
	if err != nil {
		return nil, err
	}
	return alerts, nil
}

// Update 更新预警记录
func (r *ChildAlertRepository) Update(ctx context.Context, alert *entity.ChildAlertDOEntity) error {
	alert.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", alert.ID).
		Updates(alert).Error
}

// MarkAsRead 标记为已读
func (r *ChildAlertRepository) MarkAsRead(ctx context.Context, id int64) error {
	now := time.Now()
	return r.db.WithContext(ctx).
		Model(&entity.ChildAlertDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(map[string]interface{}{
			"is_read":    true,
			"read_at":    now,
			"updated_at": now,
		}).Error
}

// MarkAsHandled 标记为已处理
func (r *ChildAlertRepository) MarkAsHandled(ctx context.Context, id int64, handlerID int64, remark string) error {
	now := time.Now()
	updates := map[string]interface{}{
		"is_handled": true,
		"handled_at": now,
		"handled_by": handlerID,
		"updated_at": now,
	}
	if remark != "" {
		updates["handle_remark"] = remark
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChildAlertDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// Delete 软删除预警记录
func (r *ChildAlertRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChildAlertDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// List 查询预警列表
func (r *ChildAlertRepository) List(ctx context.Context, query *ChildAlertListQuery) ([]*entity.ChildAlertDOEntity, int64, error) {
	var alerts []*entity.ChildAlertDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.ChildAlertDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.ChildID != nil {
			db = db.Where("child_id = ?", *query.ChildID)
		}
		if query.DeviceID != nil {
			db = db.Where("device_id = ?", *query.DeviceID)
		}
		if query.AlertType != "" {
			db = db.Where("alert_type = ?", query.AlertType)
		}
		if query.AlertLevel != nil {
			db = db.Where("alert_level = ?", *query.AlertLevel)
		}
		if query.IsRead != nil {
			db = db.Where("is_read = ?", *query.IsRead)
		}
		if query.IsHandled != nil {
			db = db.Where("is_handled = ?", *query.IsHandled)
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

	err = db.Find(&alerts).Error
	if err != nil {
		return nil, 0, err
	}

	return alerts, total, nil
}

// CountUnread 统计未读预警数量
func (r *ChildAlertRepository) CountUnread(ctx context.Context, childID int64) (int64, error) {
	var count int64
	// is_read 在 schema 中为 BOOLEAN，直接传 false。
	err := r.db.WithContext(ctx).
		Model(&entity.ChildAlertDOEntity{}).
		Where("child_id = ? AND is_read = ? AND deleted_at IS NULL", childID, false).
		Count(&count).Error
	return count, err
}

// ChildAlertListQuery 预警列表查询条件
type ChildAlertListQuery struct {
	ChildID    *int64
	DeviceID   *int64
	AlertType  string
	AlertLevel *entity.AlertLevel
	IsRead     *bool
	IsHandled  *bool
	Offset     int
	Limit      int
	OrderBy    string
	OrderDesc  bool
}
