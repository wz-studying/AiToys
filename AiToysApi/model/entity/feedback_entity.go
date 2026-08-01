package entity

import "time"

// FeedbackType 反馈类型枚举
type FeedbackType string

const (
	FeedbackTypeBug         FeedbackType = "bug"         // 功能 BUG
	FeedbackTypeFeature     FeedbackType = "feature"     // 新功能建议
	FeedbackTypeExperience  FeedbackType = "experience"  // 体验反馈
	FeedbackTypeOther       FeedbackType = "other"       // 其他
)

func (t FeedbackType) IsValid() bool {
	switch t {
	case FeedbackTypeBug, FeedbackTypeFeature, FeedbackTypeExperience, FeedbackTypeOther:
		return true
	}
	return false
}

func (t FeedbackType) Desc() string {
	switch t {
	case FeedbackTypeBug:
		return "功能 BUG"
	case FeedbackTypeFeature:
		return "新功能建议"
	case FeedbackTypeExperience:
		return "体验反馈"
	case FeedbackTypeOther:
		return "其他问题"
	default:
		return "未知"
	}
}

// FeedbackStatus 反馈处理状态枚举
type FeedbackStatus int

const (
	FeedbackStatusPending  FeedbackStatus = 1 // 待处理
	FeedbackStatusDoing    FeedbackStatus = 2 // 处理中
	FeedbackStatusResolved FeedbackStatus = 3 // 已完成
	FeedbackStatusRejected FeedbackStatus = 4 // 已驳回
)

func (s FeedbackStatus) GetByCode(code int) FeedbackStatus {
	return FeedbackStatus(code)
}

func (s FeedbackStatus) Desc() string {
	switch s {
	case FeedbackStatusPending:
		return "待处理"
	case FeedbackStatusDoing:
		return "处理中"
	case FeedbackStatusResolved:
		return "已完成"
	case FeedbackStatusRejected:
		return "已驳回"
	default:
		return "未知"
	}
}

// FeedbackSource 反馈来源枚举
type FeedbackSource string

const (
	FeedbackSourceApp     FeedbackSource = "app"     // App 端
	FeedbackSourceMiniApp FeedbackSource = "minip"   // 小程序
	FeedbackSourceDevice  FeedbackSource = "device"  // 设备端
	FeedbackSourceOther   FeedbackSource = "other"   // 其他
)

func (s FeedbackSource) IsValid() bool {
	switch s {
	case FeedbackSourceApp, FeedbackSourceMiniApp, FeedbackSourceDevice, FeedbackSourceOther:
		return true
	case "":
		return true
	}
	return false
}

// FeedbackDOEntity 用户反馈表
type FeedbackDOEntity struct {
	ID         int64          `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID     *int64         `json:"userId" gorm:"column:user_id;index"`
	Type       FeedbackType   `json:"type" gorm:"column:type;size:20;not null;default:'other'"`
	Content    string         `json:"content" gorm:"column:content;type:text;not null"`
	Contact    *string        `json:"contact" gorm:"column:contact;size:100"`
	Source     FeedbackSource `json:"source" gorm:"column:source;size:20;not null;default:'app'"`
	ClientIP   *string        `json:"clientIp" gorm:"column:client_ip;size:64"`
	UserAgent  *string        `json:"userAgent" gorm:"column:user_agent;size:255"`
	DeviceSN   *string        `json:"deviceSn" gorm:"column:device_sn;size:64"`
	AppVersion *string        `json:"appVersion" gorm:"column:app_version;size:20"`
	Status     FeedbackStatus `json:"status" gorm:"column:status;default:1;not null"`
	Remark     *string        `json:"remark" gorm:"column:remark;type:text"`
	CreatedAt  time.Time      `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt  time.Time      `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	DeletedAt  *time.Time     `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (FeedbackDOEntity) TableName() string {
	return "feedback"
}