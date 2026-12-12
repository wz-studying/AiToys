package handler_test

import (
	"database/sql/driver"
	"net/http"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/testutil"
)

// childRow 构造一行 child_info 数据（仅填充被测字段）。
func childRow(id, userID int64) []driver.Value {
	return []driver.Value{
		id, userID, "小明", nil, nil, nil, nil,
		int64(1), "小伴小伴", true, int64(1), nil,
		time.Now(), nil, time.Now(), nil, nil,
	}
}

// ChildInfoColumns child_info 表查询列集合。
var ChildInfoColumns = []string{
	"id", "user_id", "child_name", "birth_date", "gender", "avatar", "personality",
	"preferred_voice", "wake_word", "emotion_alert_enabled", "status", "ext_data",
	"created_at", "created_by", "updated_at", "updated_by", "deleted_at",
}

// TestGetChildDeniedForOtherUser 读取他人儿童应返回 404。
func TestGetChildDeniedForOtherUser(t *testing.T) {
	te, tm := newAuthApp(t)

	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(10, 2)))

	resp := te.DoWithHeaders(http.MethodGet, "/api/v1/children/10", nil, bearer(t, tm, 1))
	resp.AssertCode(t, 50004)
	resp.AssertContains(t, "资源不存在")
}

// TestGetChildAllowedForOwner 读取自己的儿童应成功。
func TestGetChildAllowedForOwner(t *testing.T) {
	te, tm := newAuthApp(t)

	// 归属中间件与 handler 各查一次
	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(10, 1)))
	te.Mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(ChildInfoColumns, childRow(10, 1)))

	resp := te.DoWithHeaders(http.MethodGet, "/api/v1/children/10", nil, bearer(t, tm, 1))
	resp.AssertSuccess(t)
}

// TestGetUserDeniedForOtherUser 读取他人账号应返回 404。
func TestGetUserDeniedForOtherUser(t *testing.T) {
	te, tm := newAuthApp(t)

	resp := te.DoWithHeaders(http.MethodGet, "/api/v1/users/2", nil, bearer(t, tm, 1))
	resp.AssertCode(t, 50004)
}

// TestChangePasswordDeniedForOtherUser 修改他人密码应被拒绝。
func TestChangePasswordDeniedForOtherUser(t *testing.T) {
	te, tm := newAuthApp(t)

	resp := te.DoWithHeaders(http.MethodPut, "/api/v1/users/2/password", map[string]any{
		"oldPassword": "old",
		"newPassword": "new",
	}, bearer(t, tm, 1))
	resp.AssertCode(t, 50004)
}
