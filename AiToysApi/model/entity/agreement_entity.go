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

// AgreementDOEntity 协议版本表
//
// 表结构由 DB 维护（见 migrations）。约束说明：
//  - is_active=true 表示当前生效版本；同一 type 同一时刻应仅有一条为 true。
//  - effective_at 表示版本开始生效时间；多条记录并存时按 (is_active, effective_at DESC) 排序。
//  - 没有 deleted_at，软删除通过 is_active=false 语义化处理。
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