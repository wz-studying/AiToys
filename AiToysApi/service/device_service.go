package service

import (
	"context"
	"errors"
	"log"

	"aitoys/aitoysapi/hub"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// DeviceService 设备业务逻辑
type DeviceService struct {
	deviceRepo *repository.DeviceRepository
}

// NewDeviceService 创建设备Service实例
func NewDeviceService(deviceRepo *repository.DeviceRepository) *DeviceService {
	return &DeviceService{deviceRepo: deviceRepo}
}

// RegisterDevice 注册设备
func (s *DeviceService) RegisterDevice(ctx context.Context, req *DeviceRegisterReq) (*entity.DeviceDOEntity, error) {
	if req.DeviceSN == "" {
		return nil, errors.New("设备序列号不能为空")
	}

	exists, err := s.deviceRepo.ExistsSN(ctx, req.DeviceSN, nil)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, errors.New("设备序列号已存在")
	}

	device := &entity.DeviceDOEntity{
		DeviceSN:             req.DeviceSN,
		DeviceName:           req.DeviceName,
		DeviceType:           req.DeviceType,
		Status:               entity.DeviceStatusNormal,
		IsOnline:             entity.DeviceOffline,
		CurrentMode:          entity.DeviceModeDaytime, // 默认日间模式
		AutoModeSwitch:       true,                     // 默认开启自动切换
		VisionEnable:         entity.VisionSwitchOn,    // 默认开启视觉监测
		VisionRemindHunch:    entity.VisionSwitchOn,
		VisionRemindLowHead:  entity.VisionSwitchOn,
		VisionRemindLiePhone: entity.VisionSwitchOn,
	}
	if device.DeviceName == nil {
		defaultName := "小玩偶"
		device.DeviceName = &defaultName
	}
	if device.DeviceType == nil {
		defaultType := "plush_toy"
		device.DeviceType = &defaultType
	}
	device.CreatedBy = &req.OperatorID

	if err := s.deviceRepo.Create(ctx, device); err != nil {
		return nil, err
	}

	return device, nil
}

// GetDevice 获取设备信息
func (s *DeviceService) GetDevice(ctx context.Context, id int64) (*entity.DeviceDOEntity, error) {
	return s.deviceRepo.GetByID(ctx, id)
}

// GetDeviceBySN 根据序列号获取设备
func (s *DeviceService) GetDeviceBySN(ctx context.Context, sn string) (*entity.DeviceDOEntity, error) {
	return s.deviceRepo.GetBySN(ctx, sn)
}

// UpdateDevice 更新设备信息
func (s *DeviceService) UpdateDevice(ctx context.Context, req *DeviceUpdateReq) error {
	device, err := s.deviceRepo.GetByID(ctx, req.ID)
	if err != nil {
		return errors.New("设备不存在")
	}

	if req.DeviceName != nil {
		device.DeviceName = req.DeviceName
	}
	if req.FirmwareVersion != nil {
		device.FirmwareVersion = req.FirmwareVersion
	}
	if req.AIPersona != nil {
		device.AIPersona = *req.AIPersona
	}
	if req.VisionEnable != nil {
		device.VisionEnable = *req.VisionEnable
	}
	if req.VisionRemindHunch != nil {
		device.VisionRemindHunch = *req.VisionRemindHunch
	}
	if req.VisionRemindLowHead != nil {
		device.VisionRemindLowHead = *req.VisionRemindLowHead
	}
	if req.VisionRemindLiePhone != nil {
		device.VisionRemindLiePhone = *req.VisionRemindLiePhone
	}
	if req.VisionDurationThreshold != nil {
		device.VisionDurationThreshold = *req.VisionDurationThreshold
	}

	device.UpdatedBy = &req.OperatorID
	return s.deviceRepo.Update(ctx, device)
}

// BindDevice 绑定设备
func (s *DeviceService) BindDevice(ctx context.Context, deviceID, userID, childID, operatorID int64) error {
	device, err := s.deviceRepo.GetByID(ctx, deviceID)
	if err != nil {
		return errors.New("设备不存在")
	}
	if device.Status == entity.DeviceStatusScrapped {
		return errors.New("设备已报废，无法绑定")
	}
	return s.deviceRepo.BindDevice(ctx, deviceID, userID, childID, &operatorID)
}

// UnbindDevice 解绑设备
func (s *DeviceService) UnbindDevice(ctx context.Context, deviceID, operatorID int64) error {
	_, err := s.deviceRepo.GetByID(ctx, deviceID)
	if err != nil {
		return errors.New("设备不存在")
	}
	return s.deviceRepo.UnbindDevice(ctx, deviceID, &operatorID)
}

// UpdateOnlineStatus 更新设备在线状态 + 推送 WebSocket 事件给家长
func (s *DeviceService) UpdateOnlineStatus(ctx context.Context, deviceID int64, isOnline entity.DeviceOnlineStatus) error {
	device, err := s.deviceRepo.GetByID(ctx, deviceID)
	if err != nil {
		return errors.New("设备不存在")
	}

	prevOnline := device.IsOnline
	if err := s.deviceRepo.UpdateOnlineStatus(ctx, deviceID, isOnline); err != nil {
		return err
	}

	// 仅在状态真正变化（从在线→离线，或从离线→在线）时推送
	if prevOnline != isOnline && device.UserID != nil {
		payload := map[string]interface{}{
			"deviceId":   deviceID,
			"deviceName": s.deviceNameStr(device.DeviceName),
			"status":     map[bool]string{true: "online", false: "offline"}[isOnline == entity.DeviceOnline],
		}
		hub.GetHub().Broadcast(*device.UserID, hub.EventDeviceStatus, payload)
		log.Printf("[device] publish device:status to user %d: %v", *device.UserID, payload)
	}
	return nil
}

// UpdateBattery 更新设备电量 + 推送 WebSocket 事件给家长
func (s *DeviceService) UpdateBattery(ctx context.Context, deviceID int64, battery int, operatorID *int64) error {
	device, err := s.deviceRepo.GetByID(ctx, deviceID)
	if err != nil {
		return errors.New("设备不存在")
	}

	if err := s.deviceRepo.UpdateBattery(ctx, deviceID, battery, operatorID); err != nil {
		return err
	}

	// 电量变化即推送（家长端实时感知）
	if device.UserID != nil {
		payload := map[string]interface{}{
			"deviceId": deviceID,
			"battery":  battery,
		}
		hub.GetHub().Broadcast(*device.UserID, hub.EventDeviceBattery, payload)
		log.Printf("[device] publish device:battery to user %d: %v", *device.UserID, payload)
	}
	return nil
}

// deviceNameStr 安全取设备名
func (s *DeviceService) deviceNameStr(name *string) string {
	if name != nil {
		return *name
	}
	return "小智机器人"
}

// UpdateActivity 更新设备当前动作文案 + 推送 WebSocket 事件给家长
func (s *DeviceService) UpdateActivity(ctx context.Context, deviceID int64, activity string) error {
	device, err := s.deviceRepo.GetByID(ctx, deviceID)
	if err != nil {
		return errors.New("设备不存在")
	}

	if err := s.deviceRepo.UpdateActivity(ctx, deviceID, activity); err != nil {
		return err
	}

	// 动作变化即推送（让家长实时看到"小智此刻在……"）
	if device.UserID != nil {
		payload := map[string]interface{}{
			"deviceId": deviceID,
			"activity": activity,
		}
		hub.GetHub().Broadcast(*device.UserID, hub.EventDeviceActivity, payload)
		log.Printf("[device] publish device:activity to user %d: %v", *device.UserID, payload)
	}
	return nil
}

// DeleteDevice 删除设备
func (s *DeviceService) DeleteDevice(ctx context.Context, deviceID, operatorID int64) error {
	_, err := s.deviceRepo.GetByID(ctx, deviceID)
	if err != nil {
		return errors.New("设备不存在")
	}
	return s.deviceRepo.Delete(ctx, deviceID, &operatorID)
}

// ListDevices 设备列表
func (s *DeviceService) ListDevices(ctx context.Context, req *DeviceListReq) (*DeviceListResp, error) {
	query := &repository.DeviceListQuery{
		UserID:     req.UserID,
		ChildID:    req.ChildID,
		DeviceSN:   req.DeviceSN,
		DeviceName: req.DeviceName,
		Status:     req.Status,
		IsOnline:   req.IsOnline,
		Offset:     req.Offset,
		Limit:      req.Limit,
		OrderBy:    req.OrderBy,
		OrderDesc:  req.OrderDesc,
	}

	devices, total, err := s.deviceRepo.List(ctx, query)
	if err != nil {
		return nil, err
	}

	return &DeviceListResp{
		List:  devices,
		Total: total,
	}, nil
}

// GetUserDevices 获取用户的所有设备
func (s *DeviceService) GetUserDevices(ctx context.Context, userID int64) ([]*entity.DeviceDOEntity, error) {
	return s.deviceRepo.GetByUserID(ctx, userID)
}

// UpdateMode 更新设备模式
func (s *DeviceService) UpdateMode(ctx context.Context, id int64, mode int, operatorID int64) error {
	_, err := s.deviceRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("设备不存在")
	}
	return s.deviceRepo.UpdateMode(ctx, id, entity.DeviceMode(mode), &operatorID)
}

// UpdateVisionSettings 更新视觉设置
func (s *DeviceService) UpdateVisionSettings(ctx context.Context, id int64, settings *VisionSettingsReq, operatorID int64) error {
	_, err := s.deviceRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("设备不存在")
	}

	var repoSettings *repository.VisionSettings
	if settings != nil {
		repoSettings = &repository.VisionSettings{}
		if settings.VisionEnable != nil {
			v := entity.VisionSwitchStatus(*settings.VisionEnable)
			repoSettings.VisionEnable = &v
		}
		if settings.VisionRemindHunch != nil {
			v := entity.VisionSwitchStatus(*settings.VisionRemindHunch)
			repoSettings.VisionRemindHunch = &v
		}
		if settings.VisionRemindLowHead != nil {
			v := entity.VisionSwitchStatus(*settings.VisionRemindLowHead)
			repoSettings.VisionRemindLowHead = &v
		}
		if settings.VisionRemindLiePhone != nil {
			v := entity.VisionSwitchStatus(*settings.VisionRemindLiePhone)
			repoSettings.VisionRemindLiePhone = &v
		}
		if settings.VisionDurationThreshold != nil {
			repoSettings.VisionDurationThreshold = settings.VisionDurationThreshold
		}
	}
	return s.deviceRepo.UpdateVisionSettings(ctx, id, repoSettings, &operatorID)
}

// VisionSettingsReq 视觉设置请求
type VisionSettingsReq struct {
	VisionEnable            *int
	VisionRemindHunch       *int
	VisionRemindLowHead     *int
	VisionRemindLiePhone    *int
	VisionDurationThreshold *int
}

// DeviceRegisterReq 设备注册请求
type DeviceRegisterReq struct {
	DeviceSN   string  `json:"deviceSn" binding:"required"`
	DeviceName *string `json:"deviceName"`
	DeviceType *string `json:"deviceType"`
	OperatorID int64   `json:"-"`
}

// DeviceUpdateReq 设备更新请求
type DeviceUpdateReq struct {
	ID                      int64
	DeviceName              *string
	FirmwareVersion         *string
	AIPersona               *string
	VisionEnable            *entity.VisionSwitchStatus
	VisionRemindHunch       *entity.VisionSwitchStatus
	VisionRemindLowHead     *entity.VisionSwitchStatus
	VisionRemindLiePhone    *entity.VisionSwitchStatus
	VisionDurationThreshold *int
	OperatorID              int64
}

// DeviceListReq 设备列表请求
type DeviceListReq struct {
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

// DeviceListResp 设备列表响应
type DeviceListResp struct {
	List  []*entity.DeviceDOEntity
	Total int64
}
