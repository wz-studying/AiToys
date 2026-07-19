package entity

import "time"

// ChatSessionDOEntity AI对话会话表
type ChatSessionDOEntity struct {
	ID            int64       `json:"id" gorm:"primaryKey;autoIncrement"`
	DeviceID      int64       `json:"deviceId" gorm:"column:device_id;not null"`
	ChildID       int64       `json:"childId" gorm:"column:child_id;not null"`
	Title         *string     `json:"title" gorm:"column:title;size:100"`
	ModelName     *string     `json:"modelName" gorm:"column:model_name;size:50"`
	PromptVersion *string     `json:"promptVersion" gorm:"column:prompt_version;size:20"`
	EndedAt       *time.Time  `json:"endedAt" gorm:"column:ended_at"`
	ExtData       JSONB       `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt     time.Time   `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy     *int64      `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt     time.Time   `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy     *int64      `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt     *time.Time  `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (ChatSessionDOEntity) TableName() string {
	return "chat_session"
}
