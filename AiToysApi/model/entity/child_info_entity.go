package entity

import "time"

// ChildStatus 儿童档案状态枚举
type ChildStatus int

const (
	ChildStatusNormal   ChildStatus = 1 // 正常
	ChildStatusPaused   ChildStatus = 2 // 临时停用
	ChildStatusArchived ChildStatus = 3 // 归档
)

func (s ChildStatus) GetByCode(code int) ChildStatus {
	return ChildStatus(code)
}

func (s ChildStatus) Desc() string {
	switch s {
	case ChildStatusNormal:
		return "正常"
	case ChildStatusPaused:
		return "临时停用"
	case ChildStatusArchived:
		return "归档"
	default:
		return "未知"
	}
}

// ChildGender 儿童性别枚举
type ChildGender int

const (
	ChildGenderMale   ChildGender = 1 // 男
	ChildGenderFemale ChildGender = 2 // 女
	ChildGenderOther  ChildGender = 3 // 其他
)

func (g ChildGender) GetByCode(code int) ChildGender {
	return ChildGender(code)
}

func (g ChildGender) Desc() string {
	switch g {
	case ChildGenderMale:
		return "男"
	case ChildGenderFemale:
		return "女"
	case ChildGenderOther:
		return "其他"
	default:
		return "未知"
	}
}

// PreferredVoice 偏好音色枚举
type PreferredVoice int

const (
	PreferredVoiceGentle PreferredVoice = 1 // 温柔姐姐
	PreferredVoiceBear   PreferredVoice = 2 // 憨厚小熊
)

func (v PreferredVoice) GetByCode(code int) PreferredVoice {
	return PreferredVoice(code)
}

func (v PreferredVoice) Desc() string {
	switch v {
	case PreferredVoiceGentle:
		return "温柔姐姐"
	case PreferredVoiceBear:
		return "憨厚小熊"
	default:
		return "未知"
	}
}

// ChildInfoDOEntity 儿童信息表
type ChildInfoDOEntity struct {
	ID                  int64          `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID              int64          `json:"userId" gorm:"column:user_id;not null"`
	ChildName           string         `json:"childName" gorm:"column:child_name;size:30;not null"`
	BirthDate           *time.Time     `json:"birthDate" gorm:"column:birth_date"`
	Gender              *ChildGender   `json:"gender" gorm:"column:gender"`
	Avatar              *string        `json:"avatar" gorm:"column:avatar;size:255"`
	Personality         *string        `json:"personality" gorm:"column:personality;type:text"`
	PreferredVoice      PreferredVoice `json:"preferredVoice" gorm:"column:preferred_voice;default:1"`
	WakeWord            string         `json:"wakeWord" gorm:"column:wake_word;size:20;default:'小伴小伴'"`
	EmotionAlertEnabled bool           `json:"emotionAlertEnabled" gorm:"column:emotion_alert_enabled;default:true"`
	Status              ChildStatus    `json:"status" gorm:"column:status;default:1;not null"`
	ExtData             JSONB          `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt           time.Time      `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy           *int64         `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt           time.Time      `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy           *int64         `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt           *time.Time     `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (ChildInfoDOEntity) TableName() string {
	return "child_info"
}

// StatusPtr 返回状态指针
func (s ChildStatus) Ptr() *ChildStatus {
	return &s
}

// ChildStatusPtr 创建ChildStatus指针
func ChildStatusPtr(s ChildStatus) *ChildStatus {
	return &s
}
