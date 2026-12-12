package entity

import "time"

// AgreementType 协议类型枚举
type AgreementType string

const (
	AgreementTypeUser    AgreementType = "user"    // 用户协议
	AgreementTypePrivacy AgreementType = "privacy" // 隐私政策
)

func (t AgreementType) IsValid() bool {
	return t == AgreementTypeUser || t == AgreementTypePrivacy
}

func (t AgreementType) Title() string {
	switch t {
	case AgreementTypeUser:
		return "用户协议"
	case AgreementTypePrivacy:
		return "隐私政策"
	default:
		return ""
	}
}

type AgreementDOEntity struct {
	ID          int64         `json:"id" gorm:"primaryKey;autoIncrement;column:id"`
	Type        AgreementType `json:"type" gorm:"column:type;size:20;not null"`
	Version     string        `json:"version" gorm:"column:version;size:20;not null"`
	Title       string        `json:"title" gorm:"column:title;size:100;not null"`
	Content     string        `json:"content" gorm:"column:content;type:text;not null"`
	EffectiveAt time.Time     `json:"effectiveAt" gorm:"column:effective_at;not null"`
	IsActive    bool          `json:"isActive" gorm:"column:is_active;not null;default:true"`
	CreatedAt   time.Time     `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
}

func (AgreementDOEntity) TableName() string {
	return "agreements"
}
