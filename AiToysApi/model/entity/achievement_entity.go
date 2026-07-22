package entity

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"
)

// AchievementStatus 成就状态枚举
type AchievementStatus int

const (
	AchievementStatusEnabled     AchievementStatus = 1 // 启用
	AchievementStatusDisabled    AchievementStatus = 2 // 停用
	AchievementStatusMaintenance AchievementStatus = 3 // 维护
)

func (s AchievementStatus) GetByCode(code int) AchievementStatus {
	return AchievementStatus(code)
}

func (s AchievementStatus) Desc() string {
	switch s {
	case AchievementStatusEnabled:
		return "启用"
	case AchievementStatusDisabled:
		return "停用"
	case AchievementStatusMaintenance:
		return "维护"
	default:
		return "未知"
	}
}

// UnlockCondition 解锁条件JSON
type UnlockCondition struct {
	Type        string `json:"type"`         // continuous_days/week_full_completion/continuous_emotion_days
	Threshold   int    `json:"threshold"`    // 阈值
	TargetHabit *int   `json:"target_habit"` // 目标习惯ID(可选)
}

// Value 实现driver.Valuer接口
func (c UnlockCondition) Value() (driver.Value, error) {
	return json.Marshal(c)
}

// Scan 实现sql.Scanner接口
func (c *UnlockCondition) Scan(value interface{}) error {
	if value == nil {
		return nil
	}
	bytes, ok := value.([]byte)
	if !ok {
		return errors.New("type assertion to []byte failed")
	}
	return json.Unmarshal(bytes, c)
}

// AchievementDOEntity 成就勋章定义表
type AchievementDOEntity struct {
	ID              int64             `json:"id" gorm:"primaryKey;autoIncrement"`
	Name            string            `json:"name" gorm:"column:name;size:50;not null"`
	Icon            string            `json:"icon" gorm:"column:icon;size:50;not null"`
	Description     *string           `json:"description" gorm:"column:description;size:100"`
	UnlockCondition UnlockCondition   `json:"unlockCondition" gorm:"column:unlock_condition;type:jsonb;not null"`
	BadgeColor      string            `json:"badgeColor" gorm:"column:badge_color;size:10;default:'#FFD700'"`
	UnlockAudioURL  *string           `json:"unlockAudioUrl" gorm:"column:unlock_audio_url;size:255"`
	IsHidden        bool              `json:"isHidden" gorm:"column:is_hidden;default:false"`
	SortOrder       int               `json:"sortOrder" gorm:"column:sort_order;default:0"`
	Status          AchievementStatus `json:"status" gorm:"column:status;default:1"`
	ExtData         JSONB             `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt       time.Time         `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt       time.Time         `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy       *int64            `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt       *time.Time        `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (AchievementDOEntity) TableName() string {
	return "achievement"
}

// UserAchievementDOEntity 用户已解锁的勋章
type UserAchievementDOEntity struct {
	ID             int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID        int64      `json:"childId" gorm:"column:child_id;not null"`
	AchievementID  int64      `json:"achievementId" gorm:"column:achievement_id;not null"`
	UnlockDate     time.Time  `json:"unlockDate" gorm:"column:unlock_date;not null"`
	UnlockProgress JSONB      `json:"unlockProgress" gorm:"column:unlock_progress;type:jsonb"`
	IsViewed       bool       `json:"isViewed" gorm:"column:is_viewed;default:false"`
	ViewedAt       *time.Time `json:"viewedAt" gorm:"column:viewed_at"`
	ExtData        JSONB      `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt      time.Time  `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	DeletedAt      *time.Time `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (UserAchievementDOEntity) TableName() string {
	return "user_achievement"
}
