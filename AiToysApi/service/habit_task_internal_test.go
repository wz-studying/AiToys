package service

import (
	"testing"
	"time"

	"aitoys/aitoysapi/model/entity"
)

// TestFilterTodayTasks 按重复规则过滤今日应完成任务。
//
// filterTodayTasks 是包内私有函数，因此放在同包测试文件中。
func TestFilterTodayTasks(t *testing.T) {
	now := time.Now()
	weekday := int(now.Weekday())
	dayOfMonth := now.Day()

	daily := &entity.HabitTaskDOEntity{ID: 1, Status: entity.HabitTaskStatusNormal, RepeatType: entity.RepeatTypeDaily}
	weekly := &entity.HabitTaskDOEntity{ID: 2, Status: entity.HabitTaskStatusNormal, RepeatType: entity.RepeatTypeWeekly, RepeatDays: entity.IntArray{weekday}}
	weeklyOther := &entity.HabitTaskDOEntity{ID: 3, Status: entity.HabitTaskStatusNormal, RepeatType: entity.RepeatTypeWeekly, RepeatDays: entity.IntArray{(weekday + 1) % 7}}
	monthly := &entity.HabitTaskDOEntity{ID: 4, Status: entity.HabitTaskStatusNormal, RepeatType: entity.RepeatTypeMonthly, RepeatDays: entity.IntArray{dayOfMonth}}
	paused := &entity.HabitTaskDOEntity{ID: 5, Status: entity.HabitTaskStatusPaused, RepeatType: entity.RepeatTypeDaily}
	cancelled := &entity.HabitTaskDOEntity{ID: 6, Status: entity.HabitTaskStatusCancelled, RepeatType: entity.RepeatTypeDaily}

	tasks := []*entity.HabitTaskDOEntity{daily, weekly, weeklyOther, monthly, paused, cancelled}
	result := filterTodayTasks(tasks)

	ids := make(map[int64]bool)
	for _, task := range result {
		ids[task.ID] = true
	}

	if !ids[1] {
		t.Fatal("每日任务应包含在今日任务中")
	}
	if !ids[2] {
		t.Fatal("命中星期的每周任务应包含")
	}
	if ids[3] {
		t.Fatal("未命中星期的每周任务不应包含")
	}
	if !ids[4] {
		t.Fatal("命中日期的每月任务应包含")
	}
	if ids[5] {
		t.Fatal("暂停的任务不应包含")
	}
	if ids[6] {
		t.Fatal("作废的任务不应包含")
	}
}

// TestFilterTodayTasksEmpty 空任务列表应返回空结果。
func TestFilterTodayTasksEmpty(t *testing.T) {
	result := filterTodayTasks(nil)
	if len(result) != 0 {
		t.Fatalf("空列表应返回空结果, 实际 %d 个", len(result))
	}
}
