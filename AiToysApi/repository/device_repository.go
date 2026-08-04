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

	// 兼容老库 auto_mode_switch 为 smallint（int2）的场景：
	// pgx 无法直接编码 Go 的 bool 到 OID 21 (int2)，需要显式转为 int(0/1)
	autoModeSwitchInt := 0
	if device.AutoModeSwitch {
		autoModeSwitchInt = 1
	}

	return r.db.WithContext(ctx).
		Raw(
			`INSERT INTO devices
				(device_sn, user_id, child_id, device_name, device_type, firmware_version,
				 ai_persona, config_version, config_apply_at, is_online, last_online_at,
				 battery, status, current_mode, night_mode_start, night_mode_end,
				 auto_mode_switch, vision_enable, vision_remind_hunch, vision_remind_low_head,
				 vision_remind_lie_phone, vision_duration_threshold, activated_at, ext_data,
				 created_by, updated_by, deleted_at, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
			 RETURNING id`,
			device.DeviceSN, device.UserID, device.ChildID, device.DeviceName, device.DeviceType,
			device.FirmwareVersion, device.AIPersona, device.ConfigVersion, device.ConfigApplyAt,
			device.IsOnline, device.LastOnlineAt, device.Battery, device.Status, device.CurrentMode,
			device.NightModeStart, device.NightModeEnd, autoModeSwitchInt,
			device.VisionEnable, device.VisionRemindHunch, device.VisionRemindLowHead,
			device.VisionRemindLiePhone, device.VisionDurationThreshold, device.ActivatedAt,
			device.ExtData, device.CreatedBy, device.UpdatedBy, device.DeletedAt,
			device.CreatedAt, device.UpdatedAt,
		).
		Scan(&device.ID).Error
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

	// 使用 map 构造更新值，避免 bool → smallint 编码失败
	return r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", device.ID).
		Updates(map[string]interface{}{
			"device_sn":                 device.DeviceSN,
			"user_id":                   device.UserID,
			"child_id":                  device.ChildID,
			"device_name":               device.DeviceName,
			"device_type":               device.DeviceType,
			"firmware_version":          device.FirmwareVersion,
			"ai_persona":                device.AIPersona,
			"config_version":            device.ConfigVersion,
			"config_apply_at":           device.ConfigApplyAt,
			"is_online":                 device.IsOnline,
			"last_online_at":            device.LastOnlineAt,
			"battery":                   device.Battery,
			"status":                    device.Status,
			"current_mode":              device.CurrentMode,
			"night_mode_start":          device.NightModeStart,
			"night_mode_end":            device.NightModeEnd,
			"auto_mode_switch":          boolToInt(device.AutoModeSwitch),
			"vision_enable":             device.VisionEnable,
			"vision_remind_hunch":       device.VisionRemindHunch,
			"vision_remind_low_head":    device.VisionRemindLowHead,
			"vision_remind_lie_phone":   device.VisionRemindLiePhone,
			"vision_duration_threshold": device.VisionDurationThreshold,
			"activated_at":              device.ActivatedAt,
			"ext_data":                  device.ExtData,
			"updated_by":                device.UpdatedBy,
			"updated_at":                device.UpdatedAt,
		}).Error
}

// UpdateOnlineStatus 更新设备在线状态
func (r *DeviceRepository) UpdateOnlineStatus(ctx context.Context, id int64, isOnline entity.DeviceOnlineStatus) error {
	updates := map[string]interface{}{
		"is_online":  isOnline,
		"updated_at": time.Now(),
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
		if query.CurrentMode != nil {
			db = db.Where("current_mode = ?", *query.CurrentMode)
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

// UpdateMode 更新设备模式
func (r *DeviceRepository) UpdateMode(ctx context.Context, id int64, mode entity.DeviceMode, operatorID *int64) error {
	updates := map[string]interface{}{
		"current_mode": mode,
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

// UpdateBattery 更新设备电量
func (r *DeviceRepository) UpdateBattery(ctx context.Context, id int64, battery int, operatorID *int64) error {
	updates := map[string]interface{}{
		"battery":    battery,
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

// UpdateActivity 更新设备当前动作（存入 ext_data JSONB，不持久化到独立字段）
func (r *DeviceRepository) UpdateActivity(ctx context.Context, id int64, activity string) error {
	return r.db.WithContext(ctx).
		Exec(
			`UPDATE devices
			 SET ext_data = ext_data || ?::jsonb, updated_at = ?
			 WHERE id = ? AND deleted_at IS NULL`,
			`{"current_activity": "`+activity+`"}`,
			time.Now(),
			id,
		).Error
}

// UpdateVisionSettings 更新视觉设置
func (r *DeviceRepository) UpdateVisionSettings(ctx context.Context, id int64, settings *VisionSettings, operatorID *int64) error {
	updates := map[string]interface{}{
		"updated_at": time.Now(),
	}
	if settings != nil {
		if settings.VisionEnable != nil {
			updates["vision_enable"] = *settings.VisionEnable
		}
		if settings.VisionRemindHunch != nil {
			updates["vision_remind_hunch"] = *settings.VisionRemindHunch
		}
		if settings.VisionRemindLowHead != nil {
			updates["vision_remind_low_head"] = *settings.VisionRemindLowHead
		}
		if settings.VisionRemindLiePhone != nil {
			updates["vision_remind_lie_phone"] = *settings.VisionRemindLiePhone
		}
		if settings.VisionDurationThreshold != nil {
			updates["vision_duration_threshold"] = *settings.VisionDurationThreshold
		}
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.DeviceDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// DeviceListQuery 设备列表查询条件
type DeviceListQuery struct {
	UserID      *int64
	ChildID     *int64
	DeviceSN    string
	DeviceName  string
	Status      *entity.DeviceStatus
	IsOnline    *entity.DeviceOnlineStatus
	CurrentMode *entity.DeviceMode
	Offset      int
	Limit       int
	OrderBy     string
	OrderDesc   bool
}

// VisionSettings 视觉设置
type VisionSettings struct {
	VisionEnable            *entity.VisionSwitchStatus
	VisionRemindHunch       *entity.VisionSwitchStatus
	VisionRemindLowHead     *entity.VisionSwitchStatus
	VisionRemindLiePhone    *entity.VisionSwitchStatus
	VisionDurationThreshold *int
}
