package repository_test

import (
	"context"
	"fmt"
	"os"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/testutil"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"

	"gorm.io/gorm"
)

// TestMain 给整个集成测试包设置统一的超时上限。
//
// 没有它的话，若数据库不可达，单个用例可能挂死到 go test 默认的 10 分钟超时，
// 拖垮整个测试套件。这里用 alarm 机制把包级耗时压到 2 分钟。
func TestMain(m *testing.M) {
	// 2 分钟后强制退出，避免无限挂起
	timer := time.AfterFunc(2*time.Minute, func() {
		fmt.Fprintln(os.Stderr, "[集成测试] 包级超时（2 分钟），强制退出")
		os.Exit(1)
	})
	defer timer.Stop()

	os.Exit(m.Run())
}

// newIntegrationDB 打开集成测试数据库。
//
// 若环境不具备（无 PostgreSQL），返回 nil —— 调用方应 t.Skip 跳过。
func newIntegrationDB(t *testing.T) *gorm.DB {
	t.Helper()

	db, err := testutil.NewIntegrationDB()
	if err != nil {
		t.Skipf("跳过集成测试（无法准备测试数据库）: %v", err)
	}
	return db
}

// truncateAll 清空所有业务表，保证测试之间互不干扰。
func truncateAll(t *testing.T, db *gorm.DB) {
	t.Helper()

	tables := []string{
		"child_daily_stats", "points_transaction", "child_points",
		"habit_record", "habit_task", "chat_message", "chat_session",
		"child_alert", "emotion_log", "user_achievement", "achievement",
		"child_info", "device_bind_history", "devices", "feedback",
		"encouragement_phrase", "users",
	}

	for _, table := range tables {
		if err := db.Exec("TRUNCATE TABLE " + table + " RESTART IDENTITY CASCADE").Error; err != nil {
			// 表可能不存在（如 emotion_log），忽略
			continue
		}
	}
}

// makeUser 创建一个测试用户。
func makeUser(t *testing.T, db *gorm.DB, username string) *entity.UserDOEntity {
	t.Helper()

	nickname := username + "-nick"
	email := username + "@test.local"
	user := &entity.UserDOEntity{
		Username: username,
		Email:    &email,
		Password: "hashed-password",
		Nickname: &nickname,
		Status:   entity.UserStatusNormal,
	}

	repo := repository.NewUserRepository(db)
	if err := repo.Create(context.Background(), user); err != nil {
		t.Fatalf("创建用户失败: %v", err)
	}
	return user
}

// TestUserRepositoryCreate 创建用户应回填 ID 与时间戳。
func TestUserRepositoryCreate(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	user := &entity.UserDOEntity{
		Username: "create_user",
		Password: "pwd",
		Status:   entity.UserStatusNormal,
	}

	if err := repo.Create(context.Background(), user); err != nil {
		t.Fatalf("创建失败: %v", err)
	}
	if user.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}
	if user.CreatedAt.IsZero() {
		t.Fatal("创建后未回填 CreatedAt")
	}

	// 验证落库
	got, err := repo.GetByID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.Username != "create_user" {
		t.Fatalf("用户名不匹配: %s", got.Username)
	}
	// 密码不应被 JSON 序列化
	if got.Password == "" {
		t.Fatal("密码未落库")
	}
}

// TestUserRepositoryGetByUsername 按用户名查询。
func TestUserRepositoryGetByUsername(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	created := makeUser(t, db, "byname_user")

	got, err := repo.GetByUsername(context.Background(), "byname_user")
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.ID != created.ID {
		t.Fatalf("ID 不匹配: %d vs %d", got.ID, created.ID)
	}

	// 不存在时应返回 gorm.ErrRecordNotFound
	if _, err := repo.GetByUsername(context.Background(), "not_exists_user"); err == nil {
		t.Fatal("查询不存在的用户应报错")
	}
}

// TestUserRepositoryGetByEmail 按邮箱查询。
func TestUserRepositoryGetByEmail(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	makeUser(t, db, "byemail_user")

	got, err := repo.GetByEmail(context.Background(), "byemail_user@test.local")
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.Username != "byemail_user" {
		t.Fatalf("用户名不匹配: %s", got.Username)
	}
}

// TestUserRepositoryUpdateStatus 更新状态。
func TestUserRepositoryUpdateStatus(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	user := makeUser(t, db, "status_user")

	operatorID := int64(9999)
	if err := repo.UpdateStatus(context.Background(), user.ID, entity.UserStatusFrozen, &operatorID); err != nil {
		t.Fatalf("更新状态失败: %v", err)
	}

	got, err := repo.GetByID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.Status != entity.UserStatusFrozen {
		t.Fatalf("状态未更新: %v", got.Status)
	}
}

// TestUserRepositoryUpdateLoginInfo 更新登录信息。
func TestUserRepositoryUpdateLoginInfo(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	user := makeUser(t, db, "login_user")

	loginTime := time.Now().Truncate(time.Second)
	if err := repo.UpdateLoginInfo(context.Background(), user.ID, loginTime, nil); err != nil {
		t.Fatalf("更新登录信息失败: %v", err)
	}

	got, err := repo.GetByID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.LastLoginAt == nil {
		t.Fatal("LastLoginAt 未更新")
	}
}

// TestUserRepositoryIncrementLoginAttempts 累加登录失败次数。
func TestUserRepositoryIncrementLoginAttempts(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	user := makeUser(t, db, "attempt_user")

	for i := 0; i < 3; i++ {
		if err := repo.IncrementLoginAttempts(context.Background(), user.ID); err != nil {
			t.Fatalf("累加失败: %v", err)
		}
	}

	got, err := repo.GetByID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.LoginAttempts != 3 {
		t.Fatalf("登录失败次数不匹配: %d", got.LoginAttempts)
	}
}

// TestUserRepositorySetLockUntil 设置锁定时间。
func TestUserRepositorySetLockUntil(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	user := makeUser(t, db, "lock_user")

	lockUntil := time.Now().Add(30 * time.Minute)
	if err := repo.SetLockUntil(context.Background(), user.ID, lockUntil); err != nil {
		t.Fatalf("设置锁定时间失败: %v", err)
	}

	got, err := repo.GetByID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.LockUntil == nil {
		t.Fatal("LockUntil 未设置")
	}
}

// TestUserRepositoryDelete 软删除。
func TestUserRepositoryDelete(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	user := makeUser(t, db, "delete_user")

	if err := repo.Delete(context.Background(), user.ID, nil); err != nil {
		t.Fatalf("删除失败: %v", err)
	}

	// 软删除后 GetByID 应查不到
	if _, err := repo.GetByID(context.Background(), user.ID); err == nil {
		t.Fatal("软删除后仍能查到")
	}
}

// TestUserRepositoryList 列表查询与分页。
func TestUserRepositoryList(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	for _, name := range []string{"list_a", "list_b", "list_c"} {
		makeUser(t, db, name)
	}

	// 全部
	users, total, err := repo.List(context.Background(), nil)
	if err != nil {
		t.Fatalf("列表查询失败: %v", err)
	}
	if total != 3 {
		t.Fatalf("总数不匹配: %d", total)
	}
	if len(users) != 3 {
		t.Fatalf("返回条数不匹配: %d", len(users))
	}

	// 按用户名模糊匹配
	users, total, err = repo.List(context.Background(), &repository.UserListQuery{Username: "list_a"})
	if err != nil {
		t.Fatalf("列表查询失败: %v", err)
	}
	if total != 1 {
		t.Fatalf("模糊匹配总数不匹配: %d", total)
	}
	if len(users) != 1 || users[0].Username != "list_a" {
		t.Fatalf("模糊匹配结果错误: %v", users)
	}

	// 分页
	_, total, err = repo.List(context.Background(), &repository.UserListQuery{Limit: 2, Offset: 0})
	if err != nil {
		t.Fatalf("分页查询失败: %v", err)
	}
	if total != 3 {
		t.Fatalf("分页总数不匹配: %d", total)
	}
}

// TestUserRepositoryCountByStatus 按状态计数。
func TestUserRepositoryCountByStatus(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	makeUser(t, db, "count_active")

	count, err := repo.CountByStatus(context.Background(), entity.UserStatusNormal)
	if err != nil {
		t.Fatalf("计数失败: %v", err)
	}
	if count != 1 {
		t.Fatalf("活跃用户数不匹配: %d", count)
	}

	count, err = repo.CountByStatus(context.Background(), entity.UserStatusFrozen)
	if err != nil {
		t.Fatalf("计数失败: %v", err)
	}
	if count != 0 {
		t.Fatalf("冻结用户数不匹配: %d", count)
	}
}

// TestUserRepositoryExistsUsername 用户名唯一性检查。
func TestUserRepositoryExistsUsername(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	user := makeUser(t, db, "unique_user")

	exists, err := repo.ExistsUsername(context.Background(), "unique_user", nil)
	if err != nil {
		t.Fatalf("检查失败: %v", err)
	}
	if !exists {
		t.Fatal("用户名应已存在")
	}

	// 排除自身后应返回 false
	exists, err = repo.ExistsUsername(context.Background(), "unique_user", &user.ID)
	if err != nil {
		t.Fatalf("检查失败: %v", err)
	}
	if exists {
		t.Fatal("排除自身后应返回 false")
	}

	exists, err = repo.ExistsUsername(context.Background(), "nobody_here", nil)
	if err != nil {
		t.Fatalf("检查失败: %v", err)
	}
	if exists {
		t.Fatal("不存在的用户名应返回 false")
	}
}

// TestUserRepositoryExistsEmail 邮箱唯一性检查。
func TestUserRepositoryExistsEmail(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)
	makeUser(t, db, "email_unique_user")

	exists, err := repo.ExistsEmail(context.Background(), "email_unique_user@test.local", nil)
	if err != nil {
		t.Fatalf("检查失败: %v", err)
	}
	if !exists {
		t.Fatal("邮箱应已存在")
	}
}

// TestChildInfoRepository 儿童档案仓储的完整 CRUD。
func TestChildInfoRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewChildInfoRepository(db)
	user := makeUser(t, db, "child_parent")

	gender := entity.ChildGenderMale
	birthday := time.Now().AddDate(-5, 0, 0)
	child := &entity.ChildInfoDOEntity{
		UserID:    user.ID,
		ChildName: "小明",
		Gender:    &gender,
		BirthDate: &birthday,
		Status:    entity.ChildStatusNormal,
	}

	if err := repo.Create(context.Background(), child); err != nil {
		t.Fatalf("创建儿童档案失败: %v", err)
	}
	if child.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	// 按 ID 查询
	got, err := repo.GetByID(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.ChildName != "小明" {
		t.Fatalf("姓名不匹配: %s", got.ChildName)
	}

	// 按用户查询
	children, err := repo.GetByUserID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if len(children) != 1 {
		t.Fatalf("儿童数不匹配: %d", len(children))
	}

	// 更新
	got.ChildName = "小红"
	if err := repo.Update(context.Background(), got); err != nil {
		t.Fatalf("更新失败: %v", err)
	}

	got2, err := repo.GetByID(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got2.ChildName != "小红" {
		t.Fatalf("姓名未更新: %s", got2.ChildName)
	}

	// 计数
	count, err := repo.CountByUserID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("计数失败: %v", err)
	}
	if count != 1 {
		t.Fatalf("儿童数不匹配: %d", count)
	}

	// 软删除
	if err := repo.Delete(context.Background(), child.ID, nil); err != nil {
		t.Fatalf("删除失败: %v", err)
	}
	if _, err := repo.GetByID(context.Background(), child.ID); err == nil {
		t.Fatal("软删除后仍能查到")
	}
}

// TestRepositoryConcurrentWrite 并发写入不应产生脏数据。
func TestRepositoryConcurrentWrite(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewUserRepository(db)

	const workers = 20
	errCh := make(chan error, workers)

	for i := 0; i < workers; i++ {
		go func(n int) {
			user := &entity.UserDOEntity{
				Username: "concurrent_" + string(rune('a'+n)),
				Password: "pwd",
				Status:   entity.UserStatusNormal,
			}
			errCh <- repo.Create(context.Background(), user)
		}(i)
	}

	for i := 0; i < workers; i++ {
		if err := <-errCh; err != nil {
			t.Fatalf("并发创建失败: %v", err)
		}
	}

	count, err := repo.CountByStatus(context.Background(), entity.UserStatusNormal)
	if err != nil {
		t.Fatalf("计数失败: %v", err)
	}
	if count != workers {
		t.Fatalf("并发创建数不匹配: 期望 %d, 实际 %d", workers, count)
	}
}

// TestIntegrationEnvOverride 环境变量可覆盖 DSN（CI 场景）。
func TestIntegrationEnvOverride(t *testing.T) {
	if os.Getenv("TEST_DATABASE_DSN") == "" {
		t.Skip("未设置 TEST_DATABASE_DSN")
	}
	dsn, err := testutil.IntegrationDSN()
	if err != nil {
		t.Fatalf("获取 DSN 失败: %v", err)
	}
	if dsn != os.Getenv("TEST_DATABASE_DSN") {
		t.Fatalf("DSN 不匹配: %s", dsn)
	}
}
