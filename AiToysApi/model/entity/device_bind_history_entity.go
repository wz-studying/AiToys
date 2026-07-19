package entity

import "time"

// BindType 绑定类型枚举
type BindType string

const (
	BindTypeBind   BindType = "BIND"   // 绑定
	BindTypeUnbind BindType = "UNBIND" // 解绑
)

func (t BindType) GetByCode(code string) BindType {
	return BindType(code)
}

func (t BindType) Desc() string {
	switch t {
	case BindTypeBind:
		return "绑定"
	case BindTypeUnbind:
		return "解绑"
	default:
		return "未知"
	}
}

// DeviceBindHistoryDOEntity 设备绑定历史表
type DeviceBindHistoryDOEntity struct {
	ID         int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	DeviceID   int64      `json:"deviceId" gorm:"column:device_id;not null"`
	UserID     *int64     `json:"userId" gorm:"column:user_id"`
	ChildID    *int64     `json:"childId" gorm:"column:child_id"`
	BindType   BindType   `json:"bindType" gorm:"column:bind_type;size:20;not null"`
	BindTime   time.Time  `json:"bindTime" gorm:"column:bind_time;not null;default:CURRENT_TIMESTAMP"`
	UnbindTime *time.Time `json:"unbindTime" gorm:"column:unbind_time"`
	Remark     *string    `json:"remark" gorm:"column:remark;type:text"`
	ExtData    JSONB      `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt  time.Time  `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy  *int64     `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt  time.Time  `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy  *int64     `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt  *time.Time `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (DeviceBindHistoryDOEntity) TableName() string {
	return "device_bind_history"
}
