package entity

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"
)

// PhraseCategory 激励语分类枚举
type PhraseCategory string

const (
	PhraseCategoryHabit   PhraseCategory = "habit"   // 习惯类
	PhraseCategoryEmotion PhraseCategory = "emotion" // 情绪类
	PhraseCategoryGeneral PhraseCategory = "general" // 通用类
)

func (c PhraseCategory) GetByCode(code string) PhraseCategory {
	return PhraseCategory(code)
}

func (c PhraseCategory) Desc() string {
	switch c {
	case PhraseCategoryHabit:
		return "习惯类"
	case PhraseCategoryEmotion:
		return "情绪类"
	case PhraseCategoryGeneral:
		return "通用类"
	default:
		return "未知"
	}
}

// PhraseStatus 激励语状态枚举
type PhraseStatus int

const (
	PhraseStatusEnabled  PhraseStatus = 1 // 启用
	PhraseStatusDisabled PhraseStatus = 2 // 停用
)

func (s PhraseStatus) GetByCode(code int) PhraseStatus {
	return PhraseStatus(code)
}

func (s PhraseStatus) Desc() string {
	switch s {
	case PhraseStatusEnabled:
		return "启用"
	case PhraseStatusDisabled:
		return "停用"
	default:
		return "未知"
	}
}

// EncouragementPhraseDOEntity 激励语库表
type EncouragementPhraseDOEntity struct {
	ID          int64          `json:"id" gorm:"primaryKey;autoIncrement"`
	Phrase      string         `json:"phrase" gorm:"column:phrase;size:100;not null"`
	Category    PhraseCategory `json:"category" gorm:"column:category;size:20;not null"`
	EmotionType *int           `json:"emotionType" gorm:"column:emotion_type"`
	IsVoiceOnly bool           `json:"isVoiceOnly" gorm:"column:is_voice_only;default:false"`
	AudioURL    *string        `json:"audioUrl" gorm:"column:audio_url;size:255"`
	Weight      int            `json:"weight" gorm:"column:weight;default:1"`
	Status      PhraseStatus   `json:"status" gorm:"column:status;default:1"`
	ExtData     JSONB          `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt   time.Time      `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt   time.Time      `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy   *int64         `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt   *time.Time     `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (EncouragementPhraseDOEntity) TableName() string {
	return "encouragement_phrase"
}

// DeviceInteractionType 设备交互类型枚举
type DeviceInteractionType string

const (
	InteractionTypeButtonRed    DeviceInteractionType = "button_red"     // 红色按钮
	InteractionTypeButtonYellow DeviceInteractionType = "button_yellow"  // 黄色按钮
	InteractionTypeButtonBlue   DeviceInteractionType = "button_blue"    // 蓝色按钮
	InteractionTypeEncoder      DeviceInteractionType = "encoder_rotate" // 旋钮
)

func (t DeviceInteractionType) GetByCode(code string) DeviceInteractionType {
	return DeviceInteractionType(code)
}

func (t DeviceInteractionType) Desc() string {
	switch t {
	case InteractionTypeButtonRed:
		return "红色按钮"
	case InteractionTypeButtonYellow:
		return "黄色按钮"
	case InteractionTypeButtonBlue:
		return "蓝色按钮"
	case InteractionTypeEncoder:
		return "旋钮"
	default:
		return "未知"
	}
}

// DeviceInteractionAction 交互动作枚举
type DeviceInteractionAction string

const (
	ActionShortPress  DeviceInteractionAction = "short_press"  // 短按
	ActionLongPress   DeviceInteractionAction = "long_press"   // 长按
	ActionRotateLeft  DeviceInteractionAction = "rotate_left"  // 左旋
	ActionRotateRight DeviceInteractionAction = "rotate_right" // 右旋
	ActionRotateClick DeviceInteractionAction = "rotate_click" // 旋钮按下
)

func (a DeviceInteractionAction) GetByCode(code string) DeviceInteractionAction {
	return DeviceInteractionAction(code)
}

func (a DeviceInteractionAction) Desc() string {
	switch a {
	case ActionShortPress:
		return "短按"
	case ActionLongPress:
		return "长按"
	case ActionRotateLeft:
		return "左旋"
	case ActionRotateRight:
		return "右旋"
	case ActionRotateClick:
		return "旋钮按下"
	default:
		return "未知"
	}
}

// DeviceInteractionLogDOEntity 设备物理交互日志
type DeviceInteractionLogDOEntity struct {
	ID              int64                   `json:"id" gorm:"primaryKey;autoIncrement"`
	DeviceID        int64                   `json:"deviceId" gorm:"column:device_id;not null"`
	ChildID         int64                   `json:"childId" gorm:"column:child_id;not null"`
	InteractionType DeviceInteractionType   `json:"interactionType" gorm:"column:interaction_type;size:20;not null"`
	Action          DeviceInteractionAction `json:"action" gorm:"column:action;size:20;not null"`
	SessionID       *int64                  `json:"sessionId" gorm:"column:session_id"`
	ExtData         JSONB                   `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt       time.Time               `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	DeletedAt       *time.Time              `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (DeviceInteractionLogDOEntity) TableName() string {
	return "device_interaction_log"
}

// JSONB PostgreSQL JSONB类型
type JSONB map[string]interface{}

func (j JSONB) Value() (driver.Value, error) {
	if j == nil {
		return nil, nil
	}
	return json.Marshal(j)
}

func (j *JSONB) Scan(value interface{}) error {
	if value == nil {
		*j = nil
		return nil
	}
	bytes, ok := value.([]byte)
	if !ok {
		return errors.New("type assertion to []byte failed")
	}
	return json.Unmarshal(bytes, j)
}
