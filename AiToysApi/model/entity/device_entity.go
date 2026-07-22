package entity

import "time"

// DeviceStatus 设备状态枚举
type DeviceStatus int

const (
	DeviceStatusNormal   DeviceStatus = 1 // 正常
	DeviceStatusDisabled DeviceStatus = 2 // 临时禁用
	DeviceStatusScrapped DeviceStatus = 3 // 报废归档
	DeviceStatusLocked   DeviceStatus = 4 // 升级锁定
)

func (s DeviceStatus) GetByCode(code int) DeviceStatus {
	return DeviceStatus(code)
}

func (s DeviceStatus) Desc() string {
	switch s {
	case DeviceStatusNormal:
		return "正常"
	case DeviceStatusDisabled:
		return "临时禁用"
	case DeviceStatusScrapped:
		return "报废归档"
	case DeviceStatusLocked:
		return "升级锁定"
	default:
		return "未知"
	}
}

// DeviceOnlineStatus 设备在线状态枚举
type DeviceOnlineStatus int

const (
	DeviceOffline DeviceOnlineStatus = 0 // 离线
	DeviceOnline  DeviceOnlineStatus = 1 // 在线
)

func (s DeviceOnlineStatus) GetByCode(code int) DeviceOnlineStatus {
	return DeviceOnlineStatus(code)
}

func (s DeviceOnlineStatus) Desc() string {
	switch s {
	case DeviceOffline:
		return "离线"
	case DeviceOnline:
		return "在线"
	default:
		return "未知"
	}
}

// DeviceMode 设备模式枚举
type DeviceMode int

const (
	DeviceModeDaytime DeviceMode = 1 // 日间模式(习惯教练)
	DeviceModeNight   DeviceMode = 2 // 夜间模式(情绪日记)
)

func (m DeviceMode) GetByCode(code int) DeviceMode {
	return DeviceMode(code)
}

func (m DeviceMode) Desc() string {
	switch m {
	case DeviceModeDaytime:
		return "日间模式"
	case DeviceModeNight:
		return "夜间模式"
	default:
		return "未知"
	}
}

// VisionSwitchStatus 视觉提醒开关状态枚举 (0=关闭, 1=开启)
type VisionSwitchStatus int

const (
	VisionSwitchOff VisionSwitchStatus = 0 // 关闭
	VisionSwitchOn  VisionSwitchStatus = 1 // 开启
)

func (s VisionSwitchStatus) GetByCode(code int) VisionSwitchStatus {
	return VisionSwitchStatus(code)
}

func (s VisionSwitchStatus) Desc() string {
	switch s {
	case VisionSwitchOff:
		return "关闭"
	case VisionSwitchOn:
		return "开启"
	default:
		return "未知"
	}
}

// DeviceDOEntity AI毛绒玩具硬件设备表
type DeviceDOEntity struct {
	ID                      int64              `json:"id" gorm:"primaryKey;autoIncrement"`
	DeviceSN                string             `json:"deviceSn" gorm:"column:device_sn;size:64;not null;uniqueIndex:idx_devices_sn_unique"`
	UserID                  *int64             `json:"userId" gorm:"column:user_id"`
	ChildID                 *int64             `json:"childId" gorm:"column:child_id"`
	DeviceName              *string            `json:"deviceName" gorm:"column:device_name;size:50;default:'小玩偶'"`
	DeviceType              *string            `json:"deviceType" gorm:"column:device_type;size:20;default:'plush_toy'"`
	FirmwareVersion         *string            `json:"firmwareVersion" gorm:"column:firmware_version;size:20"`
	AIPersona               string             `json:"aiPersona" gorm:"column:ai_persona;type:text;not null;default:'你是温柔可爱的陪伴玩偶，用简单易懂的儿童语气对话，引导孩子自律好习惯'"`
	ConfigVersion           *string            `json:"configVersion" gorm:"column:config_version;size:20"`
	ConfigApplyAt           *time.Time         `json:"configApplyAt" gorm:"column:config_apply_at"`
	IsOnline                DeviceOnlineStatus `json:"isOnline" gorm:"column:is_online;default:0"`
	LastOnlineAt            *time.Time         `json:"lastOnlineAt" gorm:"column:last_online_at"`
	Battery                 *int               `json:"battery" gorm:"column:battery"`
	Status                  DeviceStatus       `json:"status" gorm:"column:status;default:1;not null"`
	CurrentMode             DeviceMode         `json:"currentMode" gorm:"column:current_mode;default:1"`
	NightModeStart          *string            `json:"nightModeStart" gorm:"column:night_mode_start;type:time;default:'20:00:00'"`
	NightModeEnd            *string            `json:"nightModeEnd" gorm:"column:night_mode_end;type:time;default:'22:00:00'"`
	AutoModeSwitch          bool               `json:"autoModeSwitch" gorm:"column:auto_mode_switch;default:true"`
	VisionEnable            VisionSwitchStatus `json:"visionEnable" gorm:"column:vision_enable;default:1;not null"`
	VisionRemindHunch       VisionSwitchStatus `json:"visionRemindHunch" gorm:"column:vision_remind_hunch;default:1;not null"`
	VisionRemindLowHead     VisionSwitchStatus `json:"visionRemindLowHead" gorm:"column:vision_remind_low_head;default:1;not null"`
	VisionRemindLiePhone    VisionSwitchStatus `json:"visionRemindLiePhone" gorm:"column:vision_remind_lie_phone;default:1;not null"`
	VisionDurationThreshold int                `json:"visionDurationThreshold" gorm:"column:vision_duration_threshold;default:120;not null"`
	ActivatedAt             *time.Time         `json:"activatedAt" gorm:"column:activated_at"`
	ExtData                 JSONB              `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt               time.Time          `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy               *int64             `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt               time.Time          `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy               *int64             `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt               *time.Time         `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (DeviceDOEntity) TableName() string {
	return "devices"
}

// StatusPtr 返回设备状态指针
func (s DeviceStatus) Ptr() *DeviceStatus {
	return &s
}

// DeviceStatusPtr 创建设备状态指针
func DeviceStatusPtr(s DeviceStatus) *DeviceStatus {
	return &s
}

// OnlineStatusPtr 返回在线状态指针
func (s DeviceOnlineStatus) Ptr() *DeviceOnlineStatus {
	return &s
}

// DeviceOnlineStatusPtr 创建在线状态指针
func DeviceOnlineStatusPtr(s DeviceOnlineStatus) *DeviceOnlineStatus {
	return &s
}

// ModePtr 返回模式指针
func (m DeviceMode) Ptr() *DeviceMode {
	return &m
}

// DeviceModePtr 创建设备模式指针
func DeviceModePtr(m DeviceMode) *DeviceMode {
	return &m
}

// VisionSwitchPtr 返回视觉开关指针
func (v VisionSwitchStatus) Ptr() *VisionSwitchStatus {
	return &v
}
