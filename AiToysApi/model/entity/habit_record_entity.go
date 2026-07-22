package entity

import "time"

// HabitRecordDOEntity 每日打卡完成记录
type HabitRecordDOEntity struct {
	ID           int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	TaskID       int64      `json:"taskId" gorm:"column:task_id;not null"`
	CompleteDate time.Time  `json:"completeDate" gorm:"column:complete_date;not null"`
	IsFinish     bool       `json:"isFinish" gorm:"column:is_finish;default:false"`
	FinishTime   *time.Time `json:"finishTime" gorm:"column:finish_time"`
	DeviceID     *int64     `json:"deviceId" gorm:"column:device_id"`
	IsReminded   bool       `json:"isReminded" gorm:"column:is_reminded;default:false"`
	RemindedAt   *time.Time `json:"remindedAt" gorm:"column:reminded_at"`
	RewardPhrase *string    `json:"rewardPhrase" gorm:"column:reward_phrase;size:100"`
	ExtData      JSONB      `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt    time.Time  `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy    *int64     `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt    time.Time  `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy    *int64     `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt    *time.Time `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (HabitRecordDOEntity) TableName() string {
	return "habit_record"
}
