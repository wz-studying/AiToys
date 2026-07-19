package entity

import "time"

// ChildDailyStatsDOEntity 儿童每日统计缓存表
type ChildDailyStatsDOEntity struct {
	ID              int64       `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID         int64       `json:"childId" gorm:"column:child_id;not null"`
	StatDate        time.Time   `json:"statDate" gorm:"column:stat_date;not null"`
	HabitDone       int         `json:"habitDone" gorm:"column:habit_done;default:0"`
	HabitTotal      int         `json:"habitTotal" gorm:"column:habit_total;default:0"`
	PointsEarned    int         `json:"pointsEarned" gorm:"column:points_earned;default:0"`
	PointsUsed      int         `json:"pointsUsed" gorm:"column:points_used;default:0"`
	MessageCount    int         `json:"messageCount" gorm:"column:message_count;default:0"`
	PostureCount    int         `json:"postureCount" gorm:"column:posture_count;default:0"`
	PostureCorrect  int         `json:"postureCorrect" gorm:"column:posture_correct;default:0"`
	OnlineDuration  int         `json:"onlineDuration" gorm:"column:online_duration;default:0"`
	CreatedAt       time.Time   `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt       time.Time   `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	DeletedAt       *time.Time  `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (ChildDailyStatsDOEntity) TableName() string {
	return "child_daily_stats"
}

// HabitCompletionRate 计算打卡完成率
func (s *ChildDailyStatsDOEntity) HabitCompletionRate() float64 {
	if s.HabitTotal == 0 {
		return 0
	}
	return float64(s.HabitDone) / float64(s.HabitTotal) * 100
}

// PostureCorrectionRate 计算主动纠正率
func (s *ChildDailyStatsDOEntity) PostureCorrectionRate() float64 {
	if s.PostureCount == 0 {
		return 0
	}
	return float64(s.PostureCorrect) / float64(s.PostureCount) * 100
}
