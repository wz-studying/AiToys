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
	"golang.org/x/crypto/bcrypt"
)

// newUserService 创建带 mock DB 的用户 Service。
func newUserService(t *testing.T) (*service.UserService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewUserService(repository.NewUserRepository(mock.GORM)), mock
}

// bcryptHash 生成 bcrypt 哈希（供登录测试使用）。
func bcryptHash(t *testing.T, plain string) string {
	t.Helper()
	h, err := bcrypt.GenerateFromPassword([]byte(plain), bcrypt.MinCost)
	if err != nil {
		t.Fatalf("生成 bcrypt 哈希失败: %v", err)
	}
	return string(h)
}

// userRow 构造一行 users 表数据。
func userRow(id int64, username, hashed, nickname string, status entity.UserStatus) []driver.Value {
	return []driver.Value{
		id, username, nil, hashed, nickname, nil, nil,
		0, status, 0, nil, nil, nil,
		time.Now(), nil, time.Now(), nil, nil,
	}
}

// expectUserQuery 设置一次 users 表查询期望（忽略参数个数）。
func expectUserQuery(mock *testutil.MockDB, pattern string) *sqlmock.ExpectedQuery {
	return mock.ExpectQueryLoose(pattern)
}

// TestRegisterEmptyUsername 用户名为空应报错。
func TestRegisterEmptyUsername(t *testing.T) {
	svc, mock := newUserService(t)

	_, err := svc.Register(context.Background(), &service.UserRegisterReq{
		Username: "",
		Password: "password123",
	})
	if err == nil {
		t.Fatal("用户名为空应返回错误")
	}
	if !strings.Contains(err.Error(), "用户名不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRegisterEmptyPassword 密码为空应报错。
func TestRegisterEmptyPassword(t *testing.T) {
	svc, mock := newUserService(t)

	_, err := svc.Register(context.Background(), &service.UserRegisterReq{
		Username: "alice",
		Password: "",
	})
	if err == nil {
		t.Fatal("密码为空应返回错误")
	}
	if !strings.Contains(err.Error(), "密码不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRegisterShortPassword 密码长度不足 6 位应报错。
func TestRegisterShortPassword(t *testing.T) {
	svc, mock := newUserService(t)

	_, err := svc.Register(context.Background(), &service.UserRegisterReq{
		Username: "alice",
		Password: "12345",
	})
	if err == nil {
		t.Fatal("短密码应返回错误")
	}
	if !strings.Contains(err.Error(), "密码长度不能小于6位") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRegisterDuplicateUsername 用户名已存在应报错。
func TestRegisterDuplicateUsername(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT count\(\*\) FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(1)}))

	_, err := svc.Register(context.Background(), &service.UserRegisterReq{
		Username: "alice",
		Password: "password123",
	})
	if err == nil {
		t.Fatal("重复用户名应返回错误")
	}
	if !strings.Contains(err.Error(), "用户名已存在") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRegisterSuccess 注册成功应写入数据库并返回用户。
func TestRegisterSuccess(t *testing.T) {
	svc, mock := newUserService(t)

	// ExistsUsername -> count = 0
	expectUserQuery(mock, `SELECT count\(\*\) FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(0)}))

	// INSERT（GORM Create 带 RETURNING，走 Query 通道）
	mock.ExpectQueryLoose(`INSERT INTO "users"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	user, err := svc.Register(context.Background(), &service.UserRegisterReq{
		Username: "alice",
		Password: "password123",
		Nickname: testutil.StringPtr("爱丽丝"),
		Phone:    testutil.StringPtr("13800138000"),
	})
	if err != nil {
		t.Fatalf("注册失败: %v", err)
	}
	if user == nil {
		t.Fatal("注册应返回用户对象")
	}
	if user.Username != "alice" {
		t.Fatalf("用户名不匹配: %s", user.Username)
	}
	if user.Status != entity.UserStatusNormal {
		t.Fatalf("默认状态应为正常, 实际 %d", user.Status)
	}
	if user.EmailVerified != entity.EmailUnverified {
		t.Fatalf("默认邮箱验证状态应为未验证, 实际 %d", user.EmailVerified)
	}
	// 密码必须已哈希，不能是明文
	if user.Password == "password123" {
		t.Fatal("密码不应以明文存储")
	}
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte("password123")); err != nil {
		t.Fatalf("密码哈希校验失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestRegisterDuplicateEmail 邮箱已被注册应报错。
func TestRegisterDuplicateEmail(t *testing.T) {
	svc, mock := newUserService(t)

	// 用户名不存在
	expectUserQuery(mock, `SELECT count\(\*\) FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(0)}))
	// 邮箱已存在
	expectUserQuery(mock, `SELECT count\(\*\) FROM "users" WHERE email`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(1)}))

	_, err := svc.Register(context.Background(), &service.UserRegisterReq{
		Username: "alice",
		Password: "password123",
		Email:    testutil.StringPtr("alice@example.com"),
	})
	if err == nil {
		t.Fatal("重复邮箱应返回错误")
	}
	if !strings.Contains(err.Error(), "邮箱已被注册") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestLoginSuccess 正确凭据应登录成功。
func TestLoginSuccess(t *testing.T) {
	svc, mock := newUserService(t)

	hashed := bcryptHash(t, "password123")
	expectUserQuery(mock, `SELECT \* FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", hashed, "爱丽丝", entity.UserStatusNormal)))

	// UpdateLoginInfo
	mock.ExpectExecLoose("UPDATE \"users\"").
		WillReturnResult(sqlmock.NewResult(0, 1))

	user, err := svc.Login(context.Background(), "alice", "password123")
	if err != nil {
		t.Fatalf("登录失败: %v", err)
	}
	if user.ID != 1 || user.Username != "alice" {
		t.Fatalf("返回的用户不匹配: %+v", user)
	}
	mock.AssertExpectations()
}

// TestLoginWrongPassword 密码错误应返回统一错误信息。
func TestLoginWrongPassword(t *testing.T) {
	svc, mock := newUserService(t)

	hashed := bcryptHash(t, "password123")
	expectUserQuery(mock, `SELECT \* FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", hashed, "", entity.UserStatusNormal)))

	// IncrementLoginAttempts
	mock.ExpectExecLoose("UPDATE \"users\"").
		WillReturnResult(sqlmock.NewResult(0, 1))

	_, err := svc.Login(context.Background(), "alice", "wrong-password")
	if err == nil {
		t.Fatal("错误密码应返回错误")
	}
	// 不应泄露"密码错误"还是"用户不存在"
	if err.Error() != "用户名或密码错误" {
		t.Fatalf("错误信息应统一, 实际: %v", err)
	}
	mock.AssertExpectations()
}

// TestLoginUserNotFound 用户不存在应返回统一错误信息。
func TestLoginUserNotFound(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT \* FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows(testutil.UserColumns))

	_, err := svc.Login(context.Background(), "nobody", "password123")
	if err == nil {
		t.Fatal("用户不存在应返回错误")
	}
	if err.Error() != "用户名或密码错误" {
		t.Fatalf("错误信息应统一, 实际: %v", err)
	}
	mock.AssertExpectations()
}

// TestLoginFrozenAccount 冻结账号应拒绝登录。
func TestLoginFrozenAccount(t *testing.T) {
	svc, mock := newUserService(t)

	hashed := bcryptHash(t, "password123")
	expectUserQuery(mock, `SELECT \* FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", hashed, "", entity.UserStatusFrozen)))

	_, err := svc.Login(context.Background(), "alice", "password123")
	if err == nil {
		t.Fatal("冻结账号应返回错误")
	}
	if !strings.Contains(err.Error(), "永久冻结") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestLoginCancelledAccount 已注销账号应拒绝登录。
func TestLoginCancelledAccount(t *testing.T) {
	svc, mock := newUserService(t)

	hashed := bcryptHash(t, "password123")
	expectUserQuery(mock, `SELECT \* FROM "users" WHERE username`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", hashed, "", entity.UserStatusCancelled)))

	_, err := svc.Login(context.Background(), "alice", "password123")
	if err == nil {
		t.Fatal("已注销账号应返回错误")
	}
	if !strings.Contains(err.Error(), "已注销") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestChangePasswordSuccess 修改密码成功。
func TestChangePasswordSuccess(t *testing.T) {
	svc, mock := newUserService(t)

	hashed := bcryptHash(t, "old-password")
	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", hashed, "", entity.UserStatusNormal)))

	mock.ExpectExecLoose("UPDATE \"users\"").
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.ChangePassword(context.Background(), 1, "old-password", "new-password")
	if err != nil {
		t.Fatalf("修改密码失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestChangePasswordWrongOld 原密码错误应报错。
func TestChangePasswordWrongOld(t *testing.T) {
	svc, mock := newUserService(t)

	hashed := bcryptHash(t, "old-password")
	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", hashed, "", entity.UserStatusNormal)))

	err := svc.ChangePassword(context.Background(), 1, "wrong-old", "new-password")
	if err == nil {
		t.Fatal("原密码错误应返回错误")
	}
	if !strings.Contains(err.Error(), "原密码错误") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestChangePasswordShortNew 新密码过短应报错。
func TestChangePasswordShortNew(t *testing.T) {
	svc, mock := newUserService(t)

	hashed := bcryptHash(t, "old-password")
	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", hashed, "", entity.UserStatusNormal)))

	err := svc.ChangePassword(context.Background(), 1, "old-password", "123")
	if err == nil {
		t.Fatal("新密码过短应返回错误")
	}
	if !strings.Contains(err.Error(), "新密码长度不能小于6位") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestChangePasswordUserNotFound 用户不存在应报错。
func TestChangePasswordUserNotFound(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns))

	err := svc.ChangePassword(context.Background(), 999, "old", "new-password")
	if err == nil {
		t.Fatal("用户不存在应返回错误")
	}
	if !errors.Is(err, service.ErrNotFound) {
		t.Fatalf("错误应为 ErrNotFound: %v", err)
	}
	mock.AssertExpectations()
}

// TestUpdateUserNotFound 更新不存在的用户应报错。
func TestUpdateUserNotFound(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns))

	operatorID := int64(999)
	err := svc.UpdateUser(context.Background(), &service.UserUpdateReq{
		ID:         999,
		Nickname:   testutil.StringPtr("新昵称"),
		OperatorID: &operatorID,
	})
	if err == nil {
		t.Fatal("用户不存在应返回错误")
	}
	if !errors.Is(err, service.ErrNotFound) {
		t.Fatalf("错误应为 ErrNotFound: %v", err)
	}
	mock.AssertExpectations()
}

// TestUpdateUserForbidden 操作他人账号应被拒绝。
func TestUpdateUserForbidden(t *testing.T) {
	svc, _ := newUserService(t)

	operatorID := int64(2)
	err := svc.UpdateUser(context.Background(), &service.UserUpdateReq{
		ID:         1,
		Nickname:   testutil.StringPtr("新昵称"),
		OperatorID: &operatorID,
	})
	if !errors.Is(err, service.ErrForbidden) {
		t.Fatalf("错误应为 ErrForbidden: %v", err)
	}
}

// TestUpdateUserSuccess 更新用户信息成功。
func TestUpdateUserSuccess(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", "hashed", "旧昵称", entity.UserStatusNormal)))

	mock.ExpectExecLoose("UPDATE \"users\"").
		WillReturnResult(sqlmock.NewResult(0, 1))

	operatorID := int64(1)
	err := svc.UpdateUser(context.Background(), &service.UserUpdateReq{
		ID:         1,
		Nickname:   testutil.StringPtr("新昵称"),
		OperatorID: &operatorID,
	})
	if err != nil {
		t.Fatalf("更新用户失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestUpdateStatusSameStatus 状态未变化时应直接返回成功且不写库。
func TestUpdateStatusSameStatus(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", "hashed", "", entity.UserStatusNormal)))

	err := svc.UpdateStatus(context.Background(), 1, entity.UserStatusNormal, 1)
	if err != nil {
		t.Fatalf("同状态更新应成功: %v", err)
	}
	mock.AssertExpectations()
}

// TestUpdateStatusChanged 状态变化应写库。
func TestUpdateStatusChanged(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", "hashed", "", entity.UserStatusNormal)))

	mock.ExpectExecLoose("UPDATE \"users\"").
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.UpdateStatus(context.Background(), 1, entity.UserStatusFrozen, 1)
	if err != nil {
		t.Fatalf("更新状态失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestDeleteUserSuccess 删除用户成功。
func TestDeleteUserSuccess(t *testing.T) {
	svc, mock := newUserService(t)

	expectUserQuery(mock, `SELECT \* FROM "users" WHERE id`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", "hashed", "", entity.UserStatusNormal)))

	mock.ExpectExecLoose("UPDATE \"users\"").
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.DeleteUser(context.Background(), 1, 1)
	if err != nil {
		t.Fatalf("删除用户失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestListUsersSuccess 用户列表查询成功。
func TestListUsersSuccess(t *testing.T) {
	svc, mock := newUserService(t)

	// COUNT 查询
	expectUserQuery(mock, `SELECT count\(\*\) FROM "users"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(2)}))
	// 列表查询
	expectUserQuery(mock, `SELECT \* FROM "users"`).
		WillReturnRows(testutil.Rows(testutil.UserColumns,
			userRow(1, "alice", "hashed", "", entity.UserStatusNormal),
			userRow(2, "bob", "hashed", "", entity.UserStatusNormal)))

	resp, err := svc.ListUsers(context.Background(), &service.UserListReq{
		Username: "a",
		Limit:    10,
	})
	if err != nil {
		t.Fatalf("查询用户列表失败: %v", err)
	}
	if resp.Total != 2 {
		t.Fatalf("总数不匹配: 期望 2, 实际 %d", resp.Total)
	}
	if len(resp.List) != 2 {
		t.Fatalf("列表长度不匹配: 期望 2, 实际 %d", len(resp.List))
	}
	mock.AssertExpectations()
}
