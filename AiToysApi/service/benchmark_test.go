package service_test

import (
	"context"
	"database/sql/driver"
	"fmt"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/testutil"
	"aitoys/aitoysapi/model/entity"
)

// BenchmarkPointsTrend 基准测试：积分趋势聚合（7 天窗口）。
func BenchmarkPointsTrend(b *testing.B) {
	svc, mock := newPointsServiceB(b)

	// 构造 500 条流水的 mock 数据
	rows := make([][]driver.Value, 0, 500)
	base := time.Now()
	for i := 0; i < 500; i++ {
		rows = append(rows, transRow(int64(i+1), 100, 10, entity.PointsTypeTaskReward, base.AddDate(0, 0, -i%30)))
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		mock.ExpectQueryLoose(`SELECT \* FROM "points_transaction" WHERE child_id`).
			WillReturnRows(testutil.Rows(testutil.TransColumns, rows...))

		if _, err := svc.GetTrend(context.Background(), 100, 7); err != nil {
			b.Fatalf("获取趋势失败: %v", err)
		}
	}
}

// BenchmarkGetTodaySummary 基准测试：今日打卡汇总。
func BenchmarkGetTodaySummary(b *testing.B) {
	svc, mock := newRecordServiceB(b)

	tasks := make([][]driver.Value, 0, 20)
	records := make([][]driver.Value, 0, 20)
	for i := 0; i < 20; i++ {
		tasks = append(tasks, taskRow(int64(i+1), 100, fmt.Sprintf("任务%d", i+1), entity.HabitTaskStatusNormal, 10))
		records = append(records, recordRow(int64(i+1), int64(i+1), i%2 == 0, time.Now()))
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE \(child_id`).
			WillReturnRows(testutil.Rows(testutil.TaskColumns, tasks...))
		mock.ExpectQueryLoose(`SELECT .* FROM "habit_record" JOIN habit_task`).
			WillReturnRows(testutil.Rows(testutil.RecordColumns, records...))

		if _, err := svc.GetTodaySummary(context.Background(), 100); err != nil {
			b.Fatalf("获取汇总失败: %v", err)
		}
	}
}

// BenchmarkGetMonthCalendar 基准测试：月历生成。
func BenchmarkGetMonthCalendar(b *testing.B) {
	svc, mock := newRecordServiceB(b)

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		mock.ExpectQueryLoose(`SELECT .* FROM "habit_record" JOIN habit_task`).
			WillReturnRows(testutil.Rows(testutil.RecordColumns))

		if _, err := svc.GetMonthCalendar(context.Background(), 100, 2026, 12); err != nil {
			b.Fatalf("获取月历失败: %v", err)
		}
	}
}

// BenchmarkGetActiveTasks 基准测试：查询启用任务列表。
func BenchmarkGetActiveTasks(b *testing.B) {
	svc, mock := newTaskServiceB(b)

	rows := make([][]driver.Value, 0, 20)
	for i := 0; i < 20; i++ {
		rows = append(rows, taskRow(int64(i+1), 100, fmt.Sprintf("任务%d", i+1), entity.HabitTaskStatusNormal, 10))
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE \(child_id`).
			WillReturnRows(testutil.Rows(testutil.TaskColumns, rows...))

		if _, err := svc.GetActiveTasks(context.Background(), 100); err != nil {
			b.Fatalf("查询任务失败: %v", err)
		}
	}
}

// BenchmarkGetTransactionsPage 基准测试：积分流水分页查询。
func BenchmarkGetTransactionsPage(b *testing.B) {
	svc, mock := newPointsServiceB(b)

	rows := make([][]driver.Value, 0, 20)
	for i := 0; i < 20; i++ {
		rows = append(rows, transRow(int64(i+1), 100, 10, entity.PointsTypeTaskReward, time.Now()))
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "points_transaction"`).
			WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(500)}))
		mock.ExpectQueryLoose(`SELECT \* FROM "points_transaction"`).
			WillReturnRows(testutil.Rows(testutil.TransColumns, rows...))

		if _, _, err := svc.GetTransactionsPage(context.Background(), 100, 1, 20, ""); err != nil {
			b.Fatalf("分页查询失败: %v", err)
		}
	}
}
