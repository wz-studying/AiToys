package entity

import "time"

// MessageRole 消息角色枚举
type MessageRole string

const (
	MessageRoleUser      MessageRole = "user"      // 用户
	MessageRoleAssistant MessageRole = "assistant"  // 助手
	MessageRoleSystem    MessageRole = "system"     // 系统
)

func (r MessageRole) GetByCode(code string) MessageRole {
	return MessageRole(code)
}

func (r MessageRole) Desc() string {
	switch r {
	case MessageRoleUser:
		return "用户"
	case MessageRoleAssistant:
		return "助手"
	case MessageRoleSystem:
		return "系统"
	default:
		return "未知"
	}
}

// RolePtr 返回角色指针
func (r MessageRole) Ptr() *MessageRole {
	return &r
}

// MessageRolePtr 创建角色指针
func MessageRolePtr(r MessageRole) *MessageRole {
	return &r
}

// ChatMessageDOEntity 对话消息明细表
type ChatMessageDOEntity struct {
	ID            int64        `json:"id" gorm:"primaryKey;autoIncrement"`
	SessionID     int64        `json:"sessionId" gorm:"column:session_id;not null"`
	Role          MessageRole  `json:"role" gorm:"column:role;size:20;not null"`
	Content       string       `json:"content" gorm:"column:content;type:text;not null"`
	AudioURL      *string      `json:"audioUrl" gorm:"column:audio_url;size:255"`
	AudioDuration *int         `json:"audioDuration" gorm:"column:audio_duration"`
	ExtData       JSONB       `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt     time.Time    `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy     *int64       `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt     time.Time    `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy     *int64       `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt     *time.Time   `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (ChatMessageDOEntity) TableName() string {
	return "chat_message"
}
