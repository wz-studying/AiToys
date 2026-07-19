package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// DeviceRepository 设备表数据库操作
type DeviceRepository struct {
	db *gorm.DB
}

// NewDeviceRepository 创建设备Repository实例
func NewDeviceRepository(db *gorm.DB) *DeviceRepository {
	return &DeviceRepository{db: db}
}

// Create 创建设备
func (r *DeviceRepository) Create(ctx context.Context, device *entity.DeviceDOEntity) error {
	now := time.Now()
	device.CreatedAt = now
	device.UpdatedAt = now
	return r.db.WithContext(ctx).Create(device).Error
}

// GetByID 根据ID查询设备
func (r *DeviceRepository) GetByID(ctx context.Context, id int64) (*entity.DeviceDOEntity, error) {
	var device entity.DeviceDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&device).Error
	if err != nil {
		return nil, err
	}
	return &device, nil
}

// GetBySN 根据设备序列号查询
func (r *DeviceRepository) GetBySN(ctx context.Context, deviceSN string) (*entity.DeviceDOEntity, error) {
	var device entity.DeviceDOEntity
	err := r.db.WithContext(ctx).
		Where("device_sn = ? AND deleted_at IS NULL", deviceSN).
		First(&device).Error
	if err != nil {
		return nil, err
	}
	return &device, nil
}

// GetByUserID 根据用户ID查询设备列表
func (r *DeviceRepository) GetByUserID(ctx context.Context, userID int64) ([]*entity.DeviceDOEntity, error) {
	var devices []*entity.DeviceDOEntity
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		Order("created_at DESC").
		Find(&devices).Error
	if err != nil {
		return nil, err
	}
	return devices, nil
}

// GetByChildID 根据儿童ID查询设备列表
func (r *DeviceRepository) GetByChildID(ctx context.Context, childID int64) ([]*entity.DeviceDOEntity, error) {
	var devices []*entity.DeviceDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Order("created_at DESC").
		Find(&devices).Error
	if err != nil {
		return nil, err
	}
	return devices, nil
}

// Update 更新设备信息
func (r *DeviceRepository) Update(ctx context.Context, device *entity.DeviceDOEntity) error {
	device.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", device.ID).
		Updates(device).Error
}

// UpdateOnlineStatus 更新设备在线状态
func (r *DeviceRepository) UpdateOnlineStatus(ctx context.Context, id int64, isOnline entity.DeviceOnlineStatus) error {
	updates := map[string]interface{}{
		"is_online":     isOnline,
		"updated_at":    time.Now(),
	}
	if isOnline == entity.DeviceOnline {
		updates["last_online_at"] = time.Now()
	}
	return r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// BindDevice 绑定设备到用户和儿童
func (r *DeviceRepository) BindDevice(ctx context.Context, id int64, userID, childID int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"user_id":      userID,
		"child_id":     childID,
		"status":       entity.DeviceStatusNormal,
		"activated_at": time.Now(),
		"updated_at":   time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// UnbindDevice 解绑设备
func (r *DeviceRepository) UnbindDevice(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"user_id":    nil,
		"child_id":   nil,
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// Delete 软删除设备
func (r *DeviceRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// List 查询设备列表
func (r *DeviceRepository) List(ctx context.Context, query *DeviceListQuery) ([]*entity.DeviceDOEntity, int64, error) {
	var devices []*entity.DeviceDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.DeviceDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.UserID != nil {
			db = db.Where("user_id = ?", *query.UserID)
		}
		if query.ChildID != nil {
			db = db.Where("child_id = ?", *query.ChildID)
		}
		if query.DeviceSN != "" {
			db = db.Where("device_sn LIKE ?", "%"+query.DeviceSN+"%")
		}
		if query.DeviceName != "" {
			db = db.Where("device_name LIKE ?", "%"+query.DeviceName+"%")
		}
		if query.Status != nil {
			db = db.Where("status = ?", *query.Status)
		}
		if query.IsOnline != nil {
			db = db.Where("is_online = ?", *query.IsOnline)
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

	err = db.Find(&devices).Error
	if err != nil {
		return nil, 0, err
	}

	return devices, total, nil
}

// CountByUserID 统计用户的设备数量
func (r *DeviceRepository) CountByUserID(ctx context.Context, userID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		Count(&count).Error
	return count, err
}

// ExistsSN 检查设备序列号是否存在
func (r *DeviceRepository) ExistsSN(ctx context.Context, deviceSN string, excludeID *int64) (bool, error) {
	var count int64
	query := r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("device_sn = ? AND deleted_at IS NULL", deviceSN)

	if excludeID != nil {
		query = query.Where("id != ?", *excludeID)
	}

	err := query.Count(&count).Error
	return count > 0, err
}

// DeviceListQuery 设备列表查询条件
type DeviceListQuery struct {
	UserID     *int64
	ChildID    *int64
	DeviceSN   string
	DeviceName string
	Status     *entity.DeviceStatus
	IsOnline   *entity.DeviceOnlineStatus
	Offset     int
	Limit      int
	OrderBy    string
	OrderDesc  bool
}
