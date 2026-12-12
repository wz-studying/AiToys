package jobs

import (
	"context"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/testutil"

	"github.com/DATA-DOG/go-sqlmock"
)

// TestDailyStatsAggregate 汇总任务应调用数据库函数并接受返回行数。
func TestDailyStatsAggregate(t *testing.T) {
	mock := testutil.NewMockDB(t)
	mock.SQL.ExpectQuery(`SELECT aggregate_daily_stats\(CURRENT_DATE - 1\)`).
		WillReturnRows(sqlmock.NewRows([]string{"aggregate_daily_stats"}).AddRow(int64(3)))

	job := NewDailyStatsAggregator(mock.GORM, time.Hour)
	job.aggregate(context.Background())

	mock.AssertExpectations()
}

// TestDataRetentionCleanOne 按策略分批删除过期行并更新清理时间。
func TestDataRetentionCleanOne(t *testing.T) {
	mock := testutil.NewMockDB(t)

	mock.SQL.ExpectExec(`DELETE FROM chat_message WHERE id IN \(SELECT id FROM chat_message WHERE created_at < \$1 ORDER BY id LIMIT \$2\)`).
		WithArgs(sqlmock.AnyArg(), 1000).
		WillReturnResult(sqlmock.NewResult(0, 5))
	mock.SQL.ExpectExec(`UPDATE data_retention_policy SET last_clean_at = \$1 WHERE id = \$2`).
		WithArgs(sqlmock.AnyArg(), int64(1)).
		WillReturnResult(sqlmock.NewResult(0, 1))

	cleaner := NewDataRetentionCleaner(mock.GORM, time.Hour)
	err := cleaner.cleanOne(context.Background(), retentionPolicy{
		ID:             1,
		TableName:      "chat_message",
		RetentionDays:  90,
		CleanBatchSize: 1000,
	}, retentionTargets["chat_message"])
	if err != nil {
		t.Fatalf("清理失败: %v", err)
	}

	mock.AssertExpectations()
}
