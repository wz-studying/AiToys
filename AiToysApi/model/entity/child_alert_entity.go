package entity

import "time"

// AlertType 预警类型枚举
type AlertType string

const (
	AlertTypePostureWarning   AlertType = "POSTURE_WARNING"   // 姿态预警
	AlertTypeLongSession      AlertType = "LONG_SESSION"      // 长时间会话
	AlertTypeHabitMissing     AlertType = "HABIT_MISSING"     // 习惯缺失
	AlertTypeDeviceOffline    AlertType = "DEVICE_OFFLINE"    // 设备离线
	AlertTypeAbnormalBehavior AlertType = "ABNORMAL_BEHAVIOR" // 异常行为
	AlertTypeEmotionalChange  AlertType = "EMOTIONAL_CHANGE"  // 情绪变化
	AlertTypeHealthRemind     AlertType = "HEALTH_REMIND"     // 健康提醒
)

func (t AlertType) GetByCode(code string) AlertType {
	return AlertType(code)
}

func (t AlertType) Desc() string {
	switch t {
	case AlertTypePostureWarning:
		return "姿态预警"
	case AlertTypeLongSession:
		return "长时间会话"
	case AlertTypeHabitMissing:
		return "习惯缺失"
	case AlertTypeDeviceOffline:
		return "设备离线"
	case AlertTypeAbnormalBehavior:
		return "异常行为"
	case AlertTypeEmotionalChange:
		return "情绪变化"
	case AlertTypeHealthRemind:
		return "健康提醒"
	default:
		return "未知"
	}
}

// AlertLevel 预警级别枚举
type AlertLevel int

const (
	AlertLevelInfo     AlertLevel = 1 // 提示
	AlertLevelWarning  AlertLevel = 2 // 警告
	AlertLevelCritical AlertLevel = 3 // 严重
)

func (l AlertLevel) GetByCode(code int) AlertLevel {
	return AlertLevel(code)
}

func (l AlertLevel) Desc() string {
	switch l {
	case AlertLevelInfo:
		return "提示"
	case AlertLevelWarning:
		return "警告"
	case AlertLevelCritical:
		return "严重"
	default:
		return "未知"
	}
}

// ChildAlertDOEntity 儿童异常行为预警表
type ChildAlertDOEntity struct {
	ID           int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID      int64      `json:"childId" gorm:"column:child_id;not null"`
	DeviceID     int64      `json:"deviceId" gorm:"column:device_id;not null"`
	AlertType    AlertType  `json:"alertType" gorm:"column:alert_type;size:30;not null"`
	AlertLevel   AlertLevel `json:"alertLevel" gorm:"column:alert_level;default:1;not null"`
	AlertTitle   string     `json:"alertTitle" gorm:"column:alert_title;size:100;not null"`
	AlertContent string     `json:"alertContent" gorm:"column:alert_content;type:text;not null"`
	AlertData    JSONB      `json:"alertData" gorm:"column:alert_data;type:jsonb"`
	IsRead       bool       `json:"isRead" gorm:"column:is_read;default:false"`
	ReadAt       *time.Time `json:"readAt" gorm:"column:read_at"`
	IsHandled    bool       `json:"isHandled" gorm:"column:is_handled;default:false"`
	HandledAt    *time.Time `json:"handledAt" gorm:"column:handled_at"`
	HandledBy    *int64     `json:"handledBy" gorm:"column:handled_by"`
	HandleRemark *string    `json:"handleRemark" gorm:"column:handle_remark;type:text"`
	ExtData      JSONB      `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt    time.Time  `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy    *int64     `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt    time.Time  `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy    *int64     `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt    *time.Time `json:"deletedAt" gorm:"column:deleted_at"`
}

func (ChildAlertDOEntity) TableName() string {
	return "child_alert"
}

// LevelPtr 返回预警级别指针
func (l AlertLevel) Ptr() *AlertLevel {
	return &l
}

// AlertLevelPtr 创建预警级别指针
func AlertLevelPtr(l AlertLevel) *AlertLevel {
	return &l
}
