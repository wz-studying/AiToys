package service_test

import (
	"context"
	"database/sql/driver"
	"strings"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/testutil"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/service"

	"github.com/DATA-DOG/go-sqlmock"
)

// newPointsService 创建带 mock DB 的积分 Service。
func newPointsService(t *testing.T) (*service.ChildPointsService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewChildPointsService(
		mock.GORM,
		repository.NewChildPointsRepository(mock.GORM),
		repository.NewPointsTransactionRepository(mock.GORM),
	), mock
}

// newPointsServiceB 创建带 mock DB 的积分 Service（供基准测试使用）。
func newPointsServiceB(t testing.TB) (*service.ChildPointsService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewChildPointsService(
		mock.GORM,
		repository.NewChildPointsRepository(mock.GORM),
		repository.NewPointsTransactionRepository(mock.GORM),
	), mock
}

// newTaskServiceB 创建带 mock DB 的习惯任务 Service（供基准测试使用）。
func newTaskServiceB(t testing.TB) (*service.HabitTaskService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewHabitTaskService(repository.NewHabitTaskRepository(mock.GORM)), mock
}

// newRecordServiceB 创建带 mock DB 的打卡记录 Service（供基准测试使用）。
func newRecordServiceB(t testing.TB) (*service.HabitRecordService, *testutil.MockDB) {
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

// pointsRow 构造一行 child_points 表数据。
func pointsRow(id, childID int64, total, used int) []driver.Value {
	return []driver.Value{
		id, childID, total, used, nil,
		time.Now(), nil, time.Now(), nil, nil,
	}
}

// transRow 构造一行 points_transaction 表数据。
func transRow(id, childID int64, amount int, txType entity.PointsTransactionType, createdAt time.Time) []driver.Value {
	return []driver.Value{
		id, childID, amount, txType, nil, nil, nil,
		createdAt, nil, createdAt, nil, nil,
	}
}

// TestGetPointsExisting 获取已有积分账户。
func TestGetPointsExisting(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			pointsRow(1, 100, 500, 200)))

	points, err := svc.GetPoints(context.Background(), 100)
	if err != nil {
		t.Fatalf("获取积分失败: %v", err)
	}
	if points.TotalPoints != 500 || points.UsedPoints != 200 {
		t.Fatalf("积分数据不匹配: %+v", points)
	}
	if points.AvailablePoints() != 300 {
		t.Fatalf("可用积分不匹配: 期望 300, 实际 %d", points.AvailablePoints())
	}
	mock.AssertExpectations()
}

// TestGetPointsCreatesMissing 积分账户不存在时应自动创建。
func TestGetPointsCreatesMissing(t *testing.T) {
	svc, mock := newPointsService(t)

	// 首次查询无结果
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns))
	// 创建
	mock.ExpectQueryLoose(`INSERT INTO "child_points"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	points, err := svc.GetPoints(context.Background(), 100)
	if err != nil {
		t.Fatalf("获取积分失败: %v", err)
	}
	if points.ChildID != 100 {
		t.Fatalf("儿童ID不匹配: %d", points.ChildID)
	}
	if points.TotalPoints != 0 || points.UsedPoints != 0 {
		t.Fatalf("新建账户积分应为 0: %+v", points)
	}
	mock.AssertExpectations()
}

// TestAddPointsInvalidChildID 儿童ID非法应报错。
func TestAddPointsInvalidChildID(t *testing.T) {
	svc, mock := newPointsService(t)

	err := svc.AddPoints(context.Background(), &service.PointsAddReq{
		ChildID: 0,
		Amount:  10,
		Type:    entity.PointsTypeTaskReward,
	})
	if err == nil {
		t.Fatal("儿童ID非法应返回错误")
	}
	if !strings.Contains(err.Error(), "儿童ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestAddPointsInvalidAmount 积分数非法应报错。
func TestAddPointsInvalidAmount(t *testing.T) {
	svc, mock := newPointsService(t)

	err := svc.AddPoints(context.Background(), &service.PointsAddReq{
		ChildID: 100,
		Amount:  0,
		Type:    entity.PointsTypeTaskReward,
	})
	if err == nil {
		t.Fatal("积分数非法应返回错误")
	}
	if !strings.Contains(err.Error(), "增加积分必须大于0") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestAddPointsEmptyType 变动类型为空应报错。
func TestAddPointsEmptyType(t *testing.T) {
	svc, mock := newPointsService(t)

	err := svc.AddPoints(context.Background(), &service.PointsAddReq{
		ChildID: 100,
		Amount:  10,
	})
	if err == nil {
		t.Fatal("变动类型为空应返回错误")
	}
	if !strings.Contains(err.Error(), "变动类型不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestAddPointsSuccess 增加积分成功并写入流水。
func TestAddPointsSuccess(t *testing.T) {
	svc, mock := newPointsService(t)

	// 同一事务：余额变更与流水写入一起提交
	mock.SQL.ExpectBegin()
	// GetOrCreate -> 已存在
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			pointsRow(1, 100, 500, 200)))
	// AddPoints 更新
	mock.ExpectExecLoose(`UPDATE "child_points"`).
		WillReturnResult(sqlmock.NewResult(0, 1))
	// 写入流水
	mock.ExpectQueryLoose(`INSERT INTO "points_transaction"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))
	mock.SQL.ExpectCommit()

	err := svc.AddPoints(context.Background(), &service.PointsAddReq{
		ChildID:    100,
		Amount:     50,
		Type:       entity.PointsTypeTaskReward,
		OperatorID: 1,
	})
	if err != nil {
		t.Fatalf("增加积分失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestUsePointsInsufficient 可用积分不足应报错。
func TestUsePointsInsufficient(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.SQL.ExpectBegin()
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			pointsRow(1, 100, 100, 80)))
	// 条件更新未命中任何行 → 可用积分不足
	mock.ExpectExecLoose(`UPDATE "child_points"`).
		WillReturnResult(sqlmock.NewResult(0, 0))
	mock.SQL.ExpectRollback()

	err := svc.UsePoints(context.Background(), &service.PointsUseReq{
		ChildID: 100,
		Amount:  50,
	})
	if err == nil {
		t.Fatal("可用积分不足应返回错误")
	}
	if !strings.Contains(err.Error(), "可用积分不足") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestUsePointsAccountNotFound 积分账户不存在应报错。
func TestUsePointsAccountNotFound(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.SQL.ExpectBegin()
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns))
	mock.SQL.ExpectRollback()

	err := svc.UsePoints(context.Background(), &service.PointsUseReq{
		ChildID: 100,
		Amount:  10,
	})
	if err == nil {
		t.Fatal("积分账户不存在应返回错误")
	}
	if !strings.Contains(err.Error(), "积分账户不存在") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestUsePointsSuccess 使用积分成功。
func TestUsePointsSuccess(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.SQL.ExpectBegin()
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			pointsRow(1, 100, 500, 0)))
	mock.ExpectExecLoose(`UPDATE "child_points"`).
		WillReturnResult(sqlmock.NewResult(0, 1))
	mock.ExpectQueryLoose(`INSERT INTO "points_transaction"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))
	mock.SQL.ExpectCommit()

	err := svc.UsePoints(context.Background(), &service.PointsUseReq{
		ChildID:    100,
		Amount:     80,
		OperatorID: 1,
	})
	if err != nil {
		t.Fatalf("使用积分失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestRedeemSuccess 兑换商品成功并返回剩余可用积分。
func TestRedeemSuccess(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.SQL.ExpectBegin()
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			pointsRow(1, 100, 500, 100)))
	mock.ExpectExecLoose(`UPDATE "child_points"`).
		WillReturnResult(sqlmock.NewResult(0, 1))
	mock.ExpectQueryLoose(`INSERT INTO "points_transaction"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))
	mock.SQL.ExpectCommit()

	remaining, err := svc.Redeem(context.Background(), 100, 200, "兑换冰淇淋")
	if err != nil {
		t.Fatalf("兑换失败: %v", err)
	}
	// 500 - 100 = 400 可用，扣 200 后剩 200
	if remaining != 200 {
		t.Fatalf("剩余积分不匹配: 期望 200, 实际 %d", remaining)
	}
	mock.AssertExpectations()
}

// TestRedeemInsufficient 积分不足时兑换应失败。
func TestRedeemInsufficient(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.SQL.ExpectBegin()
	mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			pointsRow(1, 100, 100, 0)))
	mock.SQL.ExpectRollback()

	_, err := svc.Redeem(context.Background(), 100, 500, "")
	if err == nil {
		t.Fatal("积分不足应返回错误")
	}
	if !strings.Contains(err.Error(), "可用积分不足") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRedeemInvalidCost 兑换积分数非法应报错。
func TestRedeemInvalidCost(t *testing.T) {
	svc, mock := newPointsService(t)

	_, err := svc.Redeem(context.Background(), 100, 0, "")
	if err == nil {
		t.Fatal("兑换积分数非法应返回错误")
	}
	if !strings.Contains(err.Error(), "兑换积分必须大于0") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestGetTrend 积分趋势按日聚合收入。
func TestGetTrend(t *testing.T) {
	svc, mock := newPointsService(t)

	now := time.Now()
	mock.ExpectQueryLoose(`SELECT \* FROM "points_transaction" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.TransColumns,
			transRow(1, 100, 30, entity.PointsTypeTaskReward, now),
			transRow(2, 100, 20, entity.PointsTypeTaskReward, now),
			// 负数流水（消费）不计入收入趋势
			transRow(3, 100, -50, entity.PointsTypeRedeem, now),
			// 很久以前的流水，不在 7 天窗口内
			transRow(4, 100, 999, entity.PointsTypeTaskReward, now.AddDate(0, 0, -30))))

	trend, err := svc.GetTrend(context.Background(), 100, 7)
	if err != nil {
		t.Fatalf("获取趋势失败: %v", err)
	}
	if len(trend) != 7 {
		t.Fatalf("趋势点数不匹配: 期望 7, 实际 %d", len(trend))
	}

	// 今天应有 30 + 20 = 50
	today := now.Format("2006-01-02")
	found := false
	for _, p := range trend {
		if p.Date == today {
			found = true
			if p.Points != 50 {
				t.Fatalf("今日积分不匹配: 期望 50, 实际 %d", p.Points)
			}
		}
	}
	if !found {
		t.Fatal("趋势中应包含今天的数据点")
	}
	mock.AssertExpectations()
}

// TestGetTrendEmptyDays 天数为 0 时应返回空趋势且不 panic。
func TestGetTrendEmptyDays(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "points_transaction" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.TransColumns))

	trend, err := svc.GetTrend(context.Background(), 100, 0)
	if err != nil {
		t.Fatalf("获取趋势失败: %v", err)
	}
	if len(trend) != 0 {
		t.Fatalf("天数为 0 时应返回空趋势, 实际 %d 个点", len(trend))
	}
	mock.AssertExpectations()
}

// TestGetTransactionsPageSuccess 分页查询积分流水。
func TestGetTransactionsPageSuccess(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "points_transaction"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(3)}))
	mock.ExpectQueryLoose(`SELECT \* FROM "points_transaction"`).
		WillReturnRows(testutil.Rows(testutil.TransColumns,
			transRow(1, 100, 30, entity.PointsTypeTaskReward, time.Now())))

	list, total, err := svc.GetTransactionsPage(context.Background(), 100, 1, 20, "")
	if err != nil {
		t.Fatalf("分页查询失败: %v", err)
	}
	if total != 3 {
		t.Fatalf("总数不匹配: 期望 3, 实际 %d", total)
	}
	if len(list) != 1 {
		t.Fatalf("列表长度不匹配: 期望 1, 实际 %d", len(list))
	}
	mock.AssertExpectations()
}

// TestGetTransactionsSuccess 查询积分流水列表。
func TestGetTransactionsSuccess(t *testing.T) {
	svc, mock := newPointsService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "points_transaction" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.TransColumns,
			transRow(1, 100, 30, entity.PointsTypeTaskReward, time.Now())))

	list, err := svc.GetTransactions(context.Background(), 100, 10)
	if err != nil {
		t.Fatalf("查询流水失败: %v", err)
	}
	if len(list) != 1 {
		t.Fatalf("流水数量不匹配: 期望 1, 实际 %d", len(list))
	}
	mock.AssertExpectations()
}
