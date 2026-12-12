package handler_test

import (
	"database/sql/driver"
	"net/http"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/testutil"
)

// newTestApp 创建带完整路由与 mock DB 的测试应用。
func newTestApp(t *testing.T) *testutil.TestEngine {
	t.Helper()
	te := testutil.NewTestEngine(t).WithRecovery()
	svc := testutil.NewRoutedServices(te.Mock.GORM)
	testutil.RegisterRoutes(te.Engine, svc)
	return te
}

// TestHealthEndpoint 健康检查应返回 200 与 status=ok。
func TestHealthEndpoint(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/health", nil)
	resp.AssertHTTPStatus(t, http.StatusOK)
	resp.AssertContains(t, `"status":"ok"`)
}

// TestRegisterUserSuccess 注册接口成功应返回业务码 0。
func TestRegisterUserSuccess(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(0)}))
	te.Mock.ExpectQueryLoose(`INSERT INTO "users"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	resp := te.Do(http.MethodPost, "/api/v1/users/register", map[string]any{
		"username": "alice",
		"password": "password123",
		"nickname": "爱丽丝",
	})
	resp.AssertHTTPStatus(t, http.StatusOK)
	resp.AssertSuccess(t)

	data := resp.Data()
	if data["username"] != "alice" {
		t.Fatalf("返回的用户名不匹配: %v", data["username"])
	}
	te.Mock.AssertExpectations()
}

// TestRegisterUserMissingFields 注册缺少必填字段应返回 40001。
func TestRegisterUserMissingFields(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/users/register", map[string]any{
		"username": "alice",
	})
	resp.AssertHTTPStatus(t, http.StatusOK)
	resp.AssertCode(t, 40001)
	resp.AssertContains(t, "参数错误")
}

// TestRegisterUserDuplicate 用户名重复应返回 40001。
func TestRegisterUserDuplicate(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(1)}))

	resp := te.Do(http.MethodPost, "/api/v1/users/register", map[string]any{
		"username": "alice",
		"password": "password123",
	})
	resp.AssertCode(t, 40001)
	resp.AssertContains(t, "用户名已存在")
}

// TestGetUserInvalidID 非数字 ID 应返回 40001。
func TestGetUserInvalidID(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/api/v1/users/abc", nil)
	resp.AssertCode(t, 40001)
	resp.AssertContains(t, "ID格式错误")
}

// TestGetUserNotFound 用户不存在应返回 50004。
func TestGetUserNotFound(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns))

	resp := te.Do(http.MethodGet, "/api/v1/users/1", nil)
	resp.AssertCode(t, 50004)
	resp.AssertContains(t, "用户不存在")
}

// TestGetUserSuccess 获取用户成功。
func TestGetUserSuccess(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			[]driver.Value{int64(1), "alice", nil, "hashed", "爱丽丝", nil, nil,
				0, 1, 0, nil, nil, nil,
				time.Now(), nil, time.Now(), nil, nil}))

	resp := te.Do(http.MethodGet, "/api/v1/users/1", nil)
	resp.AssertSuccess(t)

	data := resp.Data()
	if data["username"] != "alice" {
		t.Fatalf("用户名不匹配: %v", data["username"])
	}
	// 密码不得出现在响应中
	if _, exists := data["password"]; exists {
		t.Fatal("密码不应出现在响应中")
	}
}

// TestListUsersRemoved 用户列表不再对外开放。
func TestListUsersRemoved(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/api/v1/users?limit=9999", nil)
	resp.AssertHTTPStatus(t, http.StatusNotFound)
}

// TestGetPointsInvalidID 积分接口 ID 非法应返回 40001。
func TestGetPointsInvalidID(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/api/v1/children/xyz/points", nil)
	resp.AssertCode(t, 40001)
	resp.AssertContains(t, "ID格式错误")
}

// TestGetPointsSuccess 获取积分总览成功。
func TestGetPointsSuccess(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(100, 1)))
	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			[]driver.Value{int64(1), int64(100), 500, 200, nil,
				time.Now(), nil, time.Now(), nil, nil}))

	resp := te.Do(http.MethodGet, "/api/v1/children/100/points", nil)
	resp.AssertSuccess(t)

	data := resp.Data()
	if data["totalPoints"] != float64(500) {
		t.Fatalf("总积分不匹配: %v", data["totalPoints"])
	}
	if data["availablePoints"] != float64(300) {
		t.Fatalf("可用积分不匹配: %v", data["availablePoints"])
	}
	if data["spentPoints"] != float64(200) {
		t.Fatalf("已用积分不匹配: %v", data["spentPoints"])
	}
}

// TestGetProducts 商品列表接口无需数据库即可返回。
func TestGetProducts(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/api/v1/points/products", nil)
	resp.AssertSuccess(t)

	list := resp.List()
	if len(list) != 6 {
		t.Fatalf("商品数量不匹配: 期望 6, 实际 %d", len(list))
	}
}

// TestRedeemMissingBody 兑换接口缺少必填字段应返回 40001。
func TestRedeemMissingBody(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(100, 1)))

	resp := te.Do(http.MethodPost, "/api/v1/children/100/points/redeem", map[string]any{
		"productId": 3,
	})
	resp.AssertCode(t, 40001)
	resp.AssertContains(t, "参数错误")
}

// TestRedeemInsufficient 积分不足兑换应返回 50001。
func TestRedeemInsufficient(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(100, 1)))
	te.Mock.SQL.ExpectBegin()
	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_points" WHERE child_id`).
		WillReturnRows(testutil.Rows(testutil.PointsColumns,
			[]driver.Value{int64(1), int64(100), 10, 0, nil,
				time.Now(), nil, time.Now(), nil, nil}))
	te.Mock.SQL.ExpectRollback()

	resp := te.Do(http.MethodPost, "/api/v1/children/100/points/redeem", map[string]any{
		"productId": 3,
		"cost":      50,
	})
	resp.AssertCode(t, 50003)
	resp.AssertContains(t, "可用积分不足")
}

// TestCreateTaskInvalidParams 创建任务缺少必填字段应返回 40001（参数错误）。
func TestCreateTaskInvalidParams(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/tasks", map[string]any{
		"taskName": "刷牙",
	})
	resp.AssertCode(t, 40001)
	resp.AssertContains(t, "参数错误")
	resp.AssertContains(t, "ChildID")
}

// TestGetTaskNotFound 任务不存在应返回 50004。
func TestGetTaskNotFound(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "habit_task" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.TaskColumns))

	resp := te.Do(http.MethodGet, "/api/v1/tasks/999", nil)
	resp.AssertCode(t, 50004)
	resp.AssertContains(t, "资源不存在")
}

// TestGetTaskInvalidID 任务 ID 非法应返回 40001。
func TestGetTaskInvalidID(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/api/v1/tasks/not-a-number", nil)
	resp.AssertCode(t, 40001)
}

// TestCreateAlertInvalidParams 创建预警缺少必填字段应返回 40001。
func TestCreateAlertInvalidParams(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/alerts", map[string]any{
		"childId": 100,
	})
	resp.AssertCode(t, 40001)
	resp.AssertContains(t, "参数错误")
}

// TestGetUnreadAlertsCount 未读预警统计接口。
func TestGetUnreadAlertsCount(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(100, 1)))
	te.Mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "child_alert"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(5)}))

	resp := te.Do(http.MethodGet, "/api/v1/alerts/child/100/unread/count", nil)
	resp.AssertSuccess(t)
}

// TestSyncPoll 长轮询降级接口应立即返回。
func TestSyncPoll(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/api/v1/sync/poll?token="+testutil.TestAccessToken(t, 1), nil)
	resp.AssertHTTPStatus(t, http.StatusOK)
	resp.AssertSuccess(t)
}

// TestUnknownRouteNotFound 未注册路由应返回 404。
func TestUnknownRouteNotFound(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodGet, "/api/v1/not-exist", nil)
	resp.AssertHTTPStatus(t, http.StatusNotFound)
}

// TestMalformedJSONBody 请求体不是合法 JSON 应返回 40001。
func TestMalformedJSONBody(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/users/register", "{invalid json")
	resp.AssertCode(t, 40001)
}

// TestEmptyBody 请求体为空应返回 40001。
func TestEmptyBody(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/users/register", nil)
	resp.AssertCode(t, 40001)
}

// TestCreateChildSuccess 创建儿童接口成功。
func TestCreateChildSuccess(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "child_info"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(1)}))
	te.Mock.ExpectQueryLoose(`INSERT INTO child_info`).
		WillReturnRows(testutil.Rows([]string{"id"}, []driver.Value{int64(1)}))

	resp := te.Do(http.MethodPost, "/api/v1/children", map[string]any{
		"userId":    1,
		"childName": "小明",
	})
	resp.AssertSuccess(t)

	data := resp.Data()
	if data["childName"] != "小明" {
		t.Fatalf("儿童姓名不匹配: %v", data["childName"])
	}
}

// TestRegisterDeviceSuccess 注册设备接口成功。
func TestRegisterDeviceSuccess(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "devices"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(0)}))
	te.Mock.ExpectQueryLoose(`INSERT INTO devices`).
		WillReturnRows(testutil.Rows([]string{"id"}, []driver.Value{int64(1)}))

	resp := te.Do(http.MethodPost, "/api/v1/devices/register", map[string]any{
		"deviceSn": "SN-TEST-001",
	})
	resp.AssertSuccess(t)
}

// TestGetDeviceBySN 通过序列号查询设备。
func TestGetDeviceBySN(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "devices" WHERE device_sn`).
		WillReturnRows(testutil.Rows(
			[]string{"id", "device_sn", "device_name", "device_type", "status", "is_online",
				"current_mode", "auto_mode_switch", "vision_enable", "vision_remind_hunch",
				"vision_remind_low_head", "vision_remind_lie_phone", "vision_duration_threshold",
				"user_id", "child_id", "firmware_version", "ai_persona", "ext_data",
				"created_at", "created_by", "updated_at", "updated_by", "deleted_at"},
			[]driver.Value{int64(1), "SN-TEST-001", "小玩偶", "plush_toy",
				1, 0, 1, true, 0, 0, 0, 0, nil,
				nil, nil, nil, nil, nil,
				time.Now(), nil, time.Now(), nil, nil}))

	resp := te.Do(http.MethodGet, "/api/v1/devices/sn/SN-TEST-001", nil)
	resp.AssertSuccess(t)

	data := resp.Data()
	if data["deviceSn"] != "SN-TEST-001" {
		t.Fatalf("设备序列号不匹配: %v", data["deviceSn"])
	}
}

// TestSendMessageSuccess 发送消息接口成功。
func TestSendMessageSuccess(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`INSERT INTO "chat_message"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	resp := te.Do(http.MethodPost, "/api/v1/messages", map[string]any{
		"sessionId": 1,
		"role":      "user",
		"content":   "小伴，今天要刷牙哦",
	})
	resp.AssertSuccess(t)
}

// TestSendMessageInvalidParams 发送消息缺少必填字段应返回 40001。
func TestSendMessageInvalidParams(t *testing.T) {
	te := newTestApp(t)

	resp := te.Do(http.MethodPost, "/api/v1/messages", map[string]any{
		"sessionId": 1,
	})
	resp.AssertCode(t, 40001)
}

// TestGetAchievements 成就列表接口。
func TestGetAchievements(t *testing.T) {
	te := newTestApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "achievement"`).
		WillReturnRows(testutil.Rows([]string{"id", "achievement_name", "achievement_desc",
			"achievement_icon", "achievement_type", "points_reward", "unlock_condition",
			"sort_order", "ext_data", "created_at", "updated_at", "deleted_at"}))

	resp := te.Do(http.MethodGet, "/api/v1/achievements", nil)
	resp.AssertSuccess(t)
}
