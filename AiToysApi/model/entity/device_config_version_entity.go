package entity

import "time"

// DeviceConfigActiveStatus 配置激活状态枚举
type DeviceConfigActiveStatus int

const (
	ConfigInactive DeviceConfigActiveStatus = 0 // 未激活
	ConfigActive   DeviceConfigActiveStatus = 1 // 激活
)

func (s DeviceConfigActiveStatus) GetByCode(code int) DeviceConfigActiveStatus {
	return DeviceConfigActiveStatus(code)
}

func (s DeviceConfigActiveStatus) Desc() string {
	switch s {
	case ConfigInactive:
		return "未激活"
	case ConfigActive:
		return "激活"
	default:
		return "未知"
	}
}

// DeviceConfigVersionDOEntity 设备配置版本管理表
type DeviceConfigVersionDOEntity struct {
	ID                    int64                     `json:"id" gorm:"primaryKey;autoIncrement"`
	Version               string                    `json:"version" gorm:"column:version;size:20;not null"`
	ConfigName            string                    `json:"configName" gorm:"column:config_name;size:50;not null;default:'default'"`
	AIPersona             string                    `json:"aiPersona" gorm:"column:ai_persona;type:text;not null"`
	VisionSettings        JSONB                     `json:"visionSettings" gorm:"column:vision_settings;type:jsonb"`
	ConversationSettings  JSONB                     `json:"conversationSettings" gorm:"column:conversation_settings;type:jsonb"`
	IsActive              DeviceConfigActiveStatus  `json:"isActive" gorm:"column:is_active;default:1"`
	Priority              int                       `json:"priority" gorm:"column:priority;default:0"`
	ExtData               JSONB                    `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt             time.Time                 `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy             *int64                    `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt             time.Time                 `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy             *int64                    `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt             *time.Time                `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (DeviceConfigVersionDOEntity) TableName() string {
	return "device_config_version"
}
