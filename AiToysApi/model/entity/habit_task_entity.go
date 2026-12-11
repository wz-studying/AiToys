package entity

import (
	"database/sql/driver"
	"fmt"
	"strconv"
	"strings"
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

// Value 序列化为 PostgreSQL 数组字面量，如 {1,2,3}。
//
// 注意：必须用 strconv 转换，不能手工按位拼十进制，
// 否则 1 会变成 "01"、负数会变成非法字符、多位数会被截断。
func (a IntArray) Value() (driver.Value, error) {
	if a == nil || len(a) == 0 {
		return "{}", nil
	}

	parts := make([]string, 0, len(a))
	for _, v := range a {
		parts = append(parts, strconv.Itoa(v))
	}
	return "{" + strings.Join(parts, ",") + "}", nil
}

// Scan 从数据库读取整数数组。
//
// 需要兼容多种驱动返回类型：[]byte、string、[]int32、[]int64、[]int。
func (a *IntArray) Scan(value interface{}) error {
	if value == nil {
		*a = nil
		return nil
	}

	switch v := value.(type) {
	case []int32:
		result := make(IntArray, len(v))
		for i, n := range v {
			result[i] = int(n)
		}
		*a = result
		return nil

	case []int64:
		result := make(IntArray, len(v))
		for i, n := range v {
			result[i] = int(n)
		}
		*a = result
		return nil

	case []int:
		result := make(IntArray, len(v))
		copy(result, v)
		*a = result
		return nil

	case []byte:
		return a.scanString(string(v))

	case string:
		return a.scanString(v)

	default:
		return fmt.Errorf("entity.IntArray: 不支持的类型 %T", value)
	}
}

// scanString 解析 PostgreSQL 数组字面量，如 "{1,2,-3}"。
func (a *IntArray) scanString(s string) error {
	s = strings.TrimSpace(s)
	if s == "" || s == "{}" {
		*a = IntArray{}
		return nil
	}

	// 去除首尾的 {}
	if !strings.HasPrefix(s, "{") || !strings.HasSuffix(s, "}") {
		return fmt.Errorf("entity.IntArray: 非法数组字面量 %q", s)
	}
	s = s[1 : len(s)-1]
	if strings.TrimSpace(s) == "" {
		*a = IntArray{}
		return nil
	}

	parts := splitAndTrim(s, ",")
	result := make(IntArray, 0, len(parts))
	for _, part := range parts {
		part = strings.TrimSpace(part)
		if part == "" {
			return fmt.Errorf("entity.IntArray: 数组字面量 %q 含空元素", s)
		}
		n, err := strconv.Atoi(part)
		if err != nil {
			return fmt.Errorf("entity.IntArray: 解析元素 %q 失败: %w", part, err)
		}
		result = append(result, n)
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
