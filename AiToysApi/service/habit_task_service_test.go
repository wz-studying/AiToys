package service_test

import (
	"context"
	"database/sql/driver"
	"errors"
	"strings"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/testutil"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/service"

	"github.com/DATA-DOG/go-sqlmock"
)

// newTaskService 创建带 mock DB 的习惯任务 Service。
func newTaskService(t *testing.T) (*service.HabitTaskService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewHabitTaskService(repository.NewHabitTaskRepository(mock.GORM)), mock
}

// newRecordService 创建带 mock DB 的打卡记录 Service。
func newRecordService(t *testing.T) (*service.HabitRecordService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewHabitRecordService(
		mock.GORM,
		repository.NewHabitRecordRepository(mock.GORM),
		repository.NewHabitTaskRepository(mock.GORM),
		repository.NewChildPointsRepository(mock.GORM),
		repository.NewPointsTransactionRepository(mock.GORM),
	), mock
}

// taskRow 构造一行 habit_task 表数据。
func taskRow(id, childID int64, name string, status entity.HabitTaskStatus, rewardPoints int) []driver.Value {
	return []driver.Value{
		id, childID, name, nil, nil, entity.RepeatTypeDaily,
		"{}", rewardPoints, 0, "⭐", "countdown", nil, 1, status, nil,
		time.Now(), nil, time.Now(), nil, nil,
	}
}

// recordRow 构造一行 habit_record 表数据。
func recordRow(id, taskID int64, isFinish bool, completeDate time.Time) []driver.Value {
	return []driver.Value{
		id, taskID, completeDate, isFinish, nil,
		nil, time.Now(), nil, time.Now(), nil, nil,
	}
}

// TestCreateTaskInvalidChildID 儿童ID非法应报错。
func TestCreateTaskInvalidChildID(t *testing.T) {
	svc, mock := newTaskService(t)

	_, err := svc.CreateTask(context.Background(), &service.HabitTaskCreateReq{
		ChildID:  0,
		TaskName: "刷牙",
	})
	if err == nil {
		t.Fatal("儿童ID非法应返回错误")
	}
	if !strings.Contains(err.Error(), "儿童ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateTaskEmptyName 任务名为空应报错。
func TestCreateTaskEmptyName(t *testing.T) {
	svc, mock := newTaskService(t)

	_, err := svc.CreateTask(context.Background(), &service.HabitTaskCreateReq{
		ChildID:  100,
		TaskName: "",
	})
	if err == nil {
		t.Fatal("任务名为空应返回错误")
	}
	if !strings.Contains(err.Error(), "任务名称不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateTaskNameTooLong 任务名超长应报错。
func TestCreateTaskNameTooLong(t *testing.T) {
	svc, mock := newTaskService(t)

	longName := strings.Repeat("长", 51)
	_, err := svc.CreateTask(context.Background(), &service.HabitTaskCreateReq{
		ChildID:  100,
		TaskName: longName,
	})
	if err == nil {
		t.Fatal("任务名超长应返回错误")
	}
	if !strings.Contains(err.Error(), "长度不能超过50") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateTaskNegativeReward 奖励积分为负应报错。
func TestCreateTaskNegativeReward(t *testing.T) {
	svc, mock := newTaskService(t)

	_, err := svc.CreateTask(context.Background(), &service.HabitTaskCreateReq{
		ChildID:      100,
		TaskName:     "刷牙",
		RewardPoints: -1,
	})
	if err == nil {
		t.Fatal("奖励积分为负应返回错误")
	}
	if !strings.Contains(err.Error(), "奖励积分不能为负数") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateTaskSuccess 创建任务成功，默认为启用状态。
func TestCreateTaskSuccess(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`INSERT INTO "habit_task"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	task, err := svc.CreateTask(context.Background(), &service.HabitTaskCreateReq{
		ChildID:      100,
		TaskName:     "刷牙",
		RewardPoints: 20,
		RepeatType:   entity.RepeatTypeDaily,
		OperatorID:   1,
	})
	if err != nil {
		t.Fatalf("创建任务失败: %v", err)
	}
	if task.Status != entity.HabitTaskStatusNormal {
		t.Fatalf("新任务应默认为启用, 实际 %d", task.Status)
	}
	if task.TaskName != "刷牙" {
		t.Fatalf("任务名不匹配: %s", task.TaskName)
	}
	mock.AssertExpectations()
}

// TestCreateTaskInvalidRemindTime 提醒时间格式非法时应被忽略（不报错）。
func TestCreateTaskInvalidRemindTime(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`INSERT INTO "habit_task"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	task, err := svc.CreateTask(context.Background(), &service.HabitTaskCreateReq{
		ChildID:    100,
		TaskName:   "刷牙",
		RemindTime: testutil.StringPtr("25:99:99"),
	})
	if err != nil {
		t.Fatalf("非法提醒时间不应报错: %v", err)
	}
	if task.RemindTime != nil {
		t.Fatalf("非法提醒时间应被忽略, 实际 %v", *task.RemindTime)
	}
	mock.AssertExpectations()
}

// TestCreateTaskValidRemindTime 合法提醒时间应被保留。
func TestCreateTaskValidRemindTime(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`INSERT INTO "habit_task"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	task, err := svc.CreateTask(context.Background(), &service.HabitTaskCreateReq{
		ChildID:    100,
		TaskName:   "刷牙",
		RemindTime: testutil.StringPtr("08:30:00"),
	})
	if err != nil {
		t.Fatalf("创建任务失败: %v", err)
	}
	if task.RemindTime == nil || *task.RemindTime != "08:30:00" {
		t.Fatalf("提醒时间应被保留: %v", task.RemindTime)
	}
	mock.AssertExpectations()
}

// TestPauseTask 暂停任务应更新状态为暂停。
func TestPauseTask(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20)))
	mock.ExpectExecLoose(`UPDATE "habit_task"`).
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.PauseTask(context.Background(), 1, 1)
	if err != nil {
		t.Fatalf("暂停任务失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestResumeTask 恢复任务应更新状态为启用。
func TestResumeTask(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusPaused, 20)))
	mock.ExpectExecLoose(`UPDATE "habit_task"`).
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.ResumeTask(context.Background(), 1, 1)
	if err != nil {
		t.Fatalf("恢复任务失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestPauseTaskNotFound 任务不存在应报错。
func TestPauseTaskNotFound(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns))

	err := svc.PauseTask(context.Background(), 999, 1)
	if err == nil {
		t.Fatal("任务不存在应返回错误")
	}
	if !strings.Contains(err.Error(), "任务不存在") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestDeleteTask 删除任务成功。
func TestDeleteTask(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20)))
	mock.ExpectExecLoose(`UPDATE "habit_task"`).
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.DeleteTask(context.Background(), 1, 1)
	if err != nil {
		t.Fatalf("删除任务失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestUpdateTaskSuccess 更新任务成功。
func TestUpdateTaskSuccess(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20)))
	mock.ExpectExecLoose(`UPDATE "habit_task"`).
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.UpdateTask(context.Background(), &service.HabitTaskUpdateReq{
		ID:           1,
		TaskName:     testutil.StringPtr("洗脸"),
		RewardPoints: testutil.IntPtr(30),
	})
	if err != nil {
		t.Fatalf("更新任务失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestUpdateTaskEmptyName 更新时任务名为空应报错。
func TestUpdateTaskEmptyName(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20)))

	err := svc.UpdateTask(context.Background(), &service.HabitTaskUpdateReq{
		ID:       1,
		TaskName: testutil.StringPtr(""),
	})
	if err == nil {
		t.Fatal("任务名为空应返回错误")
	}
	if !strings.Contains(err.Error(), "任务名称不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestGetActiveTasks 查询儿童启用任务。
func TestGetActiveTasks(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE \(child_id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20),
			taskRow(2, 100, "洗脸", entity.HabitTaskStatusNormal, 10)))

	tasks, err := svc.GetActiveTasks(context.Background(), 100)
	if err != nil {
		t.Fatalf("查询任务失败: %v", err)
	}
	if len(tasks) != 2 {
		t.Fatalf("任务数量不匹配: 期望 2, 实际 %d", len(tasks))
	}
	mock.AssertExpectations()
}

// TestSendReminderTaskNotFound 提醒的任务不存在时应返回失败响应而非报错。
func TestSendReminderTaskNotFound(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns))

	resp, err := svc.SendReminder(context.Background(), &service.SendReminderReq{
		TaskID: 999,
	})
	if err != nil {
		t.Fatalf("任务不存在不应返回 error: %v", err)
	}
	if resp == nil {
		t.Fatal("应返回响应对象")
	}
	if resp.Success {
		t.Fatal("任务不存在时 Success 应为 false")
	}
	if resp.Message != "任务不存在" {
		t.Fatalf("提示信息不匹配: %s", resp.Message)
	}
	mock.AssertExpectations()
}

// TestSendReminderSuccess 发送提醒成功。
func TestSendReminderSuccess(t *testing.T) {
	svc, mock := newTaskService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20)))

	resp, err := svc.SendReminder(context.Background(), &service.SendReminderReq{
		TaskID:  1,
		Channel: "both",
	})
	if err != nil {
		t.Fatalf("发送提醒失败: %v", err)
	}
	if !resp.Success {
		t.Fatal("发送提醒应成功")
	}
	mock.AssertExpectations()
}

// TestCheckInInvalidTaskID 任务ID非法应报错。
func TestCheckInInvalidTaskID(t *testing.T) {
	svc, mock := newRecordService(t)

	_, err := svc.CheckIn(context.Background(), &service.HabitCheckInReq{
		TaskID:     0,
		OperatorID: 1,
	})
	if err == nil {
		t.Fatal("任务ID非法应返回错误")
	}
	if !strings.Contains(err.Error(), "任务ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCheckInInvalidOperator 操作人ID非法应报错。
func TestCheckInInvalidOperator(t *testing.T) {
	svc, mock := newRecordService(t)

	_, err := svc.CheckIn(context.Background(), &service.HabitCheckInReq{
		TaskID:     1,
		OperatorID: 0,
	})
	if err == nil {
		t.Fatal("操作人ID非法应返回错误")
	}
	if !strings.Contains(err.Error(), "操作人ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCheckInTaskNotFound 任务不存在应报错。
func TestCheckInTaskNotFound(t *testing.T) {
	svc, mock := newRecordService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns))

	_, err := svc.CheckIn(context.Background(), &service.HabitCheckInReq{
		TaskID:     999,
		OperatorID: 1,
	})
	if err == nil {
		t.Fatal("任务不存在应返回错误")
	}
	if !errors.Is(err, service.ErrNotFound) {
		t.Fatalf("错误类型不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCheckInTaskDisabled 任务未启用应拒绝打卡。
func TestCheckInTaskDisabled(t *testing.T) {
	svc, mock := newRecordService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusPaused, 20)))

	_, err := svc.CheckIn(context.Background(), &service.HabitCheckInReq{
		TaskID:     1,
		OperatorID: 1,
	})
	if err == nil {
		t.Fatal("任务未启用应返回错误")
	}
	if !strings.Contains(err.Error(), "任务未启用") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCheckInAlreadyDone 今日已打卡应拒绝重复打卡。
func TestCheckInAlreadyDone(t *testing.T) {
	svc, mock := newRecordService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20)))
	// 已存在今日完成记录
	mock.ExpectQueryLoose(`SELECT \* FROM "habit_record" WHERE task_id`).
		WillReturnRows(testutil.Rows(testutil.RecordColumns,
			recordRow(1, 1, true, time.Now())))

	_, err := svc.CheckIn(context.Background(), &service.HabitCheckInReq{
		TaskID:     1,
		OperatorID: 1,
	})
	if err == nil {
		t.Fatal("今日已打卡应返回错误")
	}
	if !strings.Contains(err.Error(), "今日已打卡") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCheckInSuccess 打卡成功并发放奖励积分。
func TestCheckInSuccess(t *testing.T) {
	svc, mock := newRecordService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20)))
	// 无今日记录
	mock.ExpectQueryLoose(`SELECT \* FROM "habit_record" WHERE task_id`).
		WillReturnRows(testutil.Rows(testutil.RecordColumns))
	// 打卡与奖励同事务
	mock.SQL.ExpectBegin()
	// 创建打卡记录
	mock.ExpectQueryLoose(`INSERT INTO "habit_record"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))
	// 确保积分账户存在
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			pointsRow(1, 100, 500, 0)))
	// 发放奖励积分
	mock.ExpectExecLoose(`UPDATE "child_points"`).
		WillReturnResult(sqlmock.NewResult(0, 1))
	// 写入积分流水
	mock.ExpectQueryLoose(`INSERT INTO "points_transaction"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))
	mock.SQL.ExpectCommit()

	record, err := svc.CheckIn(context.Background(), &service.HabitCheckInReq{
		TaskID:     1,
		OperatorID: 1,
	})
	if err != nil {
		t.Fatalf("打卡失败: %v", err)
	}
	if record == nil {
		t.Fatal("打卡应返回记录")
	}
	if !record.IsFinish {
		t.Fatal("打卡后记录应为完成状态")
	}
	mock.AssertExpectations()
}

// TestCheckInSuccessNoReward 无奖励积分的任务打卡不应写积分相关表。
func TestCheckInSuccessNoReward(t *testing.T) {
	svc, mock := newRecordService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 0)))
	mock.ExpectQueryLoose(`SELECT \* FROM "habit_record" WHERE task_id`).
		WillReturnRows(testutil.Rows(testutil.RecordColumns))
	mock.SQL.ExpectBegin()
	mock.ExpectQueryLoose(`INSERT INTO "habit_record"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))
	mock.SQL.ExpectCommit()

	_, err := svc.CheckIn(context.Background(), &service.HabitCheckInReq{
		TaskID:     1,
		OperatorID: 1,
	})
	if err != nil {
		t.Fatalf("打卡失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestGetTodaySummary 今日打卡汇总统计。
func TestGetTodaySummary(t *testing.T) {
	svc, mock := newRecordService(t)

	// 启用任务
	mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE \(child_id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns,
			taskRow(1, 100, "刷牙", entity.HabitTaskStatusNormal, 20),
			taskRow(2, 100, "洗脸", entity.HabitTaskStatusNormal, 10)))
	// 今日记录
	mock.ExpectQueryLoose(`SELECT .* FROM "habit_record" JOIN habit_task`).
		WillReturnRows(testutil.Rows(testutil.RecordColumns,
			recordRow(1, 1, true, time.Now()),
			recordRow(2, 2, false, time.Now())))

	summary, err := svc.GetTodaySummary(context.Background(), 100)
	if err != nil {
		t.Fatalf("获取汇总失败: %v", err)
	}
	if summary.TotalDue != 2 {
		t.Fatalf("应完成任务数不匹配: 期望 2, 实际 %d", summary.TotalDue)
	}
	if summary.CompletedCount != 1 {
		t.Fatalf("已完成数不匹配: 期望 1, 实际 %d", summary.CompletedCount)
	}
	if summary.TotalPoints != 30 {
		t.Fatalf("总积分不匹配: 期望 30, 实际 %d", summary.TotalPoints)
	}
	if !summary.CompletedTaskIDs[1] {
		t.Fatal("任务 1 应标记为已完成")
	}
	if summary.CompletedTaskIDs[2] {
		t.Fatal("任务 2 不应标记为已完成")
	}
	mock.AssertExpectations()
}

// TestGetMonthCalendar 月历应为 42 格（6 行）。
func TestGetMonthCalendar(t *testing.T) {
	svc, mock := newRecordService(t)

	mock.ExpectQueryLoose(`SELECT .* FROM "habit_record" JOIN habit_task`).
		WillReturnRows(testutil.Rows(testutil.RecordColumns))

	cal, err := svc.GetMonthCalendar(context.Background(), 100, 2026, 12)
	if err != nil {
		t.Fatalf("获取月历失败: %v", err)
	}
	if len(cal.Days) != 42 {
		t.Fatalf("月历格数不匹配: 期望 42, 实际 %d", len(cal.Days))
	}
	if cal.Year != 2026 || cal.Month != 12 {
		t.Fatalf("年月不匹配: %d-%d", cal.Year, cal.Month)
	}

	// 当月天数（12月有31天）应全部标记为当前月
	currentMonthDays := 0
	for _, d := range cal.Days {
		if d.IsCurrentMonth {
			currentMonthDays++
		}
	}
	if currentMonthDays != 31 {
		t.Fatalf("当月天数不匹配: 期望 31, 实际 %d", currentMonthDays)
	}
	mock.AssertExpectations()
}
