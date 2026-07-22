package entity

import (
	"database/sql/driver"
	"time"
)

// HabitTaskStatus 任务状态枚举
type HabitTaskStatus int

const (
	HabitTaskStatusNormal    HabitTaskStatus = 1 // 正常启用
	HabitTaskStatusPaused    HabitTaskStatus = 2 // 临时暂停
	HabitTaskStatusCancelled HabitTaskStatus = 3 // 作废
)

func (s HabitTaskStatus) GetByCode(code int) HabitTaskStatus {
	return HabitTaskStatus(code)
}

func (s HabitTaskStatus) Desc() string {
	switch s {
	case HabitTaskStatusNormal:
		return "正常启用"
	case HabitTaskStatusPaused:
		return "临时暂停"
	case HabitTaskStatusCancelled:
		return "作废"
	default:
		return "未知"
	}
}

// RepeatType 重复类型枚举
type RepeatType int

const (
	RepeatTypeDaily   RepeatType = 1 // 每天
	RepeatTypeWeekly  RepeatType = 2 // 每周
	RepeatTypeMonthly RepeatType = 3 // 每月
)

func (r RepeatType) GetByCode(code int) RepeatType {
	return RepeatType(code)
}

func (r RepeatType) Desc() string {
	switch r {
	case RepeatTypeDaily:
		return "每天"
	case RepeatTypeWeekly:
		return "每周"
	case RepeatTypeMonthly:
		return "每月"
	default:
		return "未知"
	}
}

// GameMode 游戏模式枚举
type GameMode string

const (
	GameModeCountdown GameMode = "countdown" // 倒计时模式
	GameModeQuiz      GameMode = "quiz"      // 问答模式
	GameModeRhythm    GameMode = "rhythm"    // 节奏模式
)

func (m GameMode) GetByCode(code string) GameMode {
	return GameMode(code)
}

func (m GameMode) Desc() string {
	switch m {
	case GameModeCountdown:
		return "倒计时"
	case GameModeQuiz:
		return "问答"
	case GameModeRhythm:
		return "节奏"
	default:
		return "未知"
	}
}

// IntArray PostgreSQL整数数组类型
type IntArray []int

func (a IntArray) Value() (driver.Value, error) {
	if a == nil || len(a) == 0 {
		return "{}", nil
	}
	var result []byte
	result = append(result, '{')
	for i, v := range a {
		if i > 0 {
			result = append(result, ',')
		}
		result = append(result, byte('0'+v/10), byte('0'+v%10))
	}
	result = append(result, '}')
	return string(result), nil
}

func (a *IntArray) Scan(value interface{}) error {
	if value == nil {
		*a = nil
		return nil
	}
	bytes, ok := value.([]byte)
	if !ok {
		return nil
	}
	str := string(bytes)
	if str == "{}" || str == "" {
		*a = []int{}
		return nil
	}
	// 去除 {}
	str = str[1 : len(str)-1]
	if str == "" {
		*a = []int{}
		return nil
	}
	var result []int
	for _, part := range splitAndTrim(str, ",") {
		var num int
		for _, c := range part {
			if c >= '0' && c <= '9' {
				num = num*10 + int(c-'0')
			}
		}
		result = append(result, num)
	}
	*a = result
	return nil
}

func splitAndTrim(s, sep string) []string {
	var result []string
	start := 0
	for i := 0; i <= len(s)-len(sep); i++ {
		if s[i:i+len(sep)] == sep {
			result = append(result, s[start:i])
			start = i + len(sep)
			i += len(sep) - 1
		}
	}
	result = append(result, s[start:])
	return result
}

// HabitTaskDOEntity 儿童自律打卡任务模板
type HabitTaskDOEntity struct {
	ID              int64           `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID         int64           `json:"childId" gorm:"column:child_id;not null"`
	TaskName        string          `json:"taskName" gorm:"column:task_name;size:50;not null"`
	TaskDesc        *string         `json:"taskDesc" gorm:"column:task_desc;type:text"`
	RemindTime      *string         `json:"remindTime" gorm:"column:remind_time;type:time"`
	RepeatType      RepeatType      `json:"repeatType" gorm:"column:repeat_type;default:1"`
	RepeatDays      IntArray        `json:"repeatDays" gorm:"column:repeat_days;type:integer[];not null"`
	RewardPoints    int             `json:"rewardPoints" gorm:"column:reward_points;default:10"`
	SortOrder       int             `json:"sortOrder" gorm:"column:sort_order;default:0"`
	Icon            string          `json:"icon" gorm:"column:icon;size:10;default:'⭐'"`
	GameMode        GameMode        `json:"gameMode" gorm:"column:game_mode;size:20;default:'countdown'"`
	EncouragePhrase *string         `json:"encouragePhrase" gorm:"column:encourage_phrase;size:100"`
	DailyTarget     int             `json:"dailyTarget" gorm:"column:daily_target;default:1"`
	Status          HabitTaskStatus `json:"status" gorm:"column:status;default:1;not null"`
	ExtData         JSONB           `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt       time.Time       `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy       *int64          `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt       time.Time       `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy       *int64          `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt       *time.Time      `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (HabitTaskDOEntity) TableName() string {
	return "habit_task"
}

// StatusPtr 返回状态指针
func (s HabitTaskStatus) Ptr() *HabitTaskStatus {
	return &s
}

// HabitTaskStatusPtr 创建状态指针
func HabitTaskStatusPtr(s HabitTaskStatus) *HabitTaskStatus {
	return &s
}
