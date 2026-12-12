package repository_test

import (
	"context"
	"testing"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"

	"gorm.io/gorm"
)

// strPtr 返回字符串指针。
func strPtr(s string) *string {
	return &s
}

// makeChild 创建一个测试儿童档案。
func makeChild(t *testing.T, db *gorm.DB, username string) *entity.ChildInfoDOEntity {
	t.Helper()

	user := makeUser(t, db, username)
	childRepo := repository.NewChildInfoRepository(db)

	child := &entity.ChildInfoDOEntity{
		UserID:    user.ID,
		ChildName: username + "-child",
		Status:    entity.ChildStatusNormal,
	}
	if err := childRepo.Create(context.Background(), child); err != nil {
		t.Fatalf("创建儿童档案失败: %v", err)
	}
	return child
}

// makeDevice 创建一台归属指定儿童的设备。
func makeDevice(t *testing.T, db *gorm.DB, child *entity.ChildInfoDOEntity, sn string) *entity.DeviceDOEntity {
	t.Helper()

	repo := repository.NewDeviceRepository(db)
	device := &entity.DeviceDOEntity{
		DeviceSN: sn,
		UserID:   &child.UserID,
		ChildID:  &child.ID,
		Status:   entity.DeviceStatusNormal,
	}
	if err := repo.Create(context.Background(), device); err != nil {
		t.Fatalf("创建设备失败: %v", err)
	}
	return device
}

// TestDeviceRepository 设备仓储的完整生命周期。
func TestDeviceRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewDeviceRepository(db)
	user := makeUser(t, db, "device_user")
	child := makeChild(t, db, "device_child_owner")

	device := &entity.DeviceDOEntity{
		DeviceSN: "SN-INT-001",
		UserID:   &user.ID,
		ChildID:  &child.ID,
		Status:   entity.DeviceStatusNormal,
	}
	if err := repo.Create(context.Background(), device); err != nil {
		t.Fatalf("创建设备失败: %v", err)
	}
	if device.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	// 按 SN 查询
	got, err := repo.GetBySN(context.Background(), "SN-INT-001")
	if err != nil {
		t.Fatalf("按 SN 查询失败: %v", err)
	}
	if got.ID != device.ID {
		t.Fatalf("设备 ID 不匹配: %d vs %d", got.ID, device.ID)
	}

	// 按用户查询
	devices, err := repo.GetByUserID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("按用户查询失败: %v", err)
	}
	if len(devices) != 1 {
		t.Fatalf("设备数不匹配: %d", len(devices))
	}

	// 按儿童查询
	devices, err = repo.GetByChildID(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("按儿童查询失败: %v", err)
	}
	if len(devices) != 1 {
		t.Fatalf("设备数不匹配: %d", len(devices))
	}

	// 在线状态
	if err := repo.UpdateOnlineStatus(context.Background(), device.ID, entity.DeviceOnline); err != nil {
		t.Fatalf("更新在线状态失败: %v", err)
	}
	got, _ = repo.GetByID(context.Background(), device.ID)
	if got.IsOnline != entity.DeviceOnline {
		t.Fatalf("在线状态未更新: %v", got.IsOnline)
	}

	// 电量
	if err := repo.UpdateBattery(context.Background(), device.ID, 88, nil); err != nil {
		t.Fatalf("更新电量失败: %v", err)
	}
	got, _ = repo.GetByID(context.Background(), device.ID)
	if got.Battery == nil || *got.Battery != 88 {
		t.Fatalf("电量未更新: %v", got.Battery)
	}

	// SN 唯一性
	exists, err := repo.ExistsSN(context.Background(), "SN-INT-001", nil)
	if err != nil {
		t.Fatalf("检查 SN 失败: %v", err)
	}
	if !exists {
		t.Fatal("SN 应已存在")
	}

	// 计数
	count, err := repo.CountByUserID(context.Background(), user.ID)
	if err != nil {
		t.Fatalf("计数失败: %v", err)
	}
	if count != 1 {
		t.Fatalf("设备数不匹配: %d", count)
	}

	// 解绑
	if err := repo.UnbindDevice(context.Background(), device.ID, nil); err != nil {
		t.Fatalf("解绑失败: %v", err)
	}
	got, _ = repo.GetByID(context.Background(), device.ID)
	if got.UserID != nil || got.ChildID != nil {
		t.Fatal("解绑后仍有关联")
	}

	// 软删除
	if err := repo.Delete(context.Background(), device.ID, nil); err != nil {
		t.Fatalf("删除失败: %v", err)
	}
	if _, err := repo.GetByID(context.Background(), device.ID); err == nil {
		t.Fatal("软删除后仍能查到")
	}
}

// TestHabitTaskRepository 习惯任务仓储。
func TestHabitTaskRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewHabitTaskRepository(db)
	child := makeChild(t, db, "task_child")

	task := &entity.HabitTaskDOEntity{
		ChildID:    child.ID,
		TaskName:   "刷牙",
		RepeatType: entity.RepeatTypeDaily,
		RepeatDays: entity.IntArray{1, 2, 3, 4, 5, 6, 7},
		Status:     entity.HabitTaskStatusNormal,
	}
	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("创建任务失败: %v", err)
	}
	if task.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	// IntArray 往返一致性（PostgreSQL integer[]）
	got, err := repo.GetByID(context.Background(), task.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if len(got.RepeatDays) != 7 {
		t.Fatalf("repeat_days 长度不匹配: %d", len(got.RepeatDays))
	}
	for i, v := range got.RepeatDays {
		if v != task.RepeatDays[i] {
			t.Fatalf("repeat_days 第 %d 项不匹配: %d vs %d", i, v, task.RepeatDays[i])
		}
	}

	// 按儿童查活跃任务
	tasks, err := repo.GetActiveTasks(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("查询活跃任务失败: %v", err)
	}
	if len(tasks) != 1 {
		t.Fatalf("活跃任务数不匹配: %d", len(tasks))
	}

	// 状态更新
	if err := repo.UpdateStatus(context.Background(), task.ID, entity.HabitTaskStatusPaused, nil); err != nil {
		t.Fatalf("更新状态失败: %v", err)
	}
	got, _ = repo.GetByID(context.Background(), task.ID)
	if got.Status != entity.HabitTaskStatusPaused {
		t.Fatalf("状态未更新: %v", got.Status)
	}

	// 计数
	count, err := repo.CountByChildID(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("计数失败: %v", err)
	}
	if count != 1 {
		t.Fatalf("任务数不匹配: %d", count)
	}
}

// TestHabitRecordRepository 打卡记录仓储。
func TestHabitRecordRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	taskRepo := repository.NewHabitTaskRepository(db)
	recordRepo := repository.NewHabitRecordRepository(db)
	child := makeChild(t, db, "record_child")

	task := &entity.HabitTaskDOEntity{
		ChildID:    child.ID,
		TaskName:   "喝水",
		RepeatType: entity.RepeatTypeDaily,
		RepeatDays: entity.IntArray{1},
		Status:     entity.HabitTaskStatusNormal,
	}
	if err := taskRepo.Create(context.Background(), task); err != nil {
		t.Fatalf("创建任务失败: %v", err)
	}

	today := time.Now().Truncate(24 * time.Hour)
	record := &entity.HabitRecordDOEntity{
		TaskID:       task.ID,
		CompleteDate: today,
		IsFinish:     true,
	}
	if err := recordRepo.Create(context.Background(), record); err != nil {
		t.Fatalf("创建记录失败: %v", err)
	}
	if record.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	// 按任务+日期查询
	got, err := recordRepo.GetByTaskIDAndDate(context.Background(), task.ID, today)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if !got.IsFinish {
		t.Fatal("完成标记未落库")
	}

	// 按任务查询列表
	records, err := recordRepo.GetByTaskID(context.Background(), task.ID, 10)
	if err != nil {
		t.Fatalf("查询列表失败: %v", err)
	}
	if len(records) != 1 {
		t.Fatalf("记录数不匹配: %d", len(records))
	}
}

// TestChildPointsRepository 积分账户与流水仓储。
func TestChildPointsRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewChildPointsRepository(db)
	transRepo := repository.NewPointsTransactionRepository(db)
	child := makeChild(t, db, "points_child")

	if err := repo.AddPoints(context.Background(), child.ID, 100, nil); err != nil {
		t.Fatalf("加分失败: %v", err)
	}

	got, err := repo.GetByChildID(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.TotalPoints != 100 {
		t.Fatalf("总积分不匹配: %d", got.TotalPoints)
	}
	if got.AvailablePoints() != 100 {
		t.Fatalf("可用积分不匹配: %d", got.AvailablePoints())
	}

	// 用分
	if err := repo.UsePoints(context.Background(), child.ID, 30, nil); err != nil {
		t.Fatalf("用分失败: %v", err)
	}
	got, _ = repo.GetByChildID(context.Background(), child.ID)
	if got.UsedPoints != 30 {
		t.Fatalf("已用积分不匹配: %d", got.UsedPoints)
	}
	if got.AvailablePoints() != 70 {
		t.Fatalf("可用积分不匹配: %d", got.AvailablePoints())
	}

	// 流水记录
	trans := &entity.PointsTransactionDOEntity{
		ChildID: child.ID,
		Amount:  100,
		Type:    entity.PointsTypeTaskReward,
	}
	if err := transRepo.Create(context.Background(), trans); err != nil {
		t.Fatalf("创建流水失败: %v", err)
	}
	if trans.ID == 0 {
		t.Fatal("创建流水后未回填 ID")
	}
}

// TestChildAlertRepository 预警仓储。
func TestChildAlertRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewChildAlertRepository(db)
	child := makeChild(t, db, "alert_child")
	device := makeDevice(t, db, child, "SN-ALERT-001")

	alertType := entity.AlertTypePostureWarning
	level := entity.AlertLevelWarning
	alert := &entity.ChildAlertDOEntity{
		ChildID:      child.ID,
		DeviceID:     device.ID,
		AlertType:    alertType,
		AlertLevel:   level,
		AlertTitle:   "情绪预警",
		AlertContent: "检测到负面情绪",
	}
	if err := repo.Create(context.Background(), alert); err != nil {
		t.Fatalf("创建预警失败: %v", err)
	}
	if alert.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	// 未读计数
	count, err := repo.CountUnread(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("计数失败: %v", err)
	}
	if count != 1 {
		t.Fatalf("未读数不匹配: %d", count)
	}

	// 标记已读
	if err := repo.MarkAsRead(context.Background(), alert.ID); err != nil {
		t.Fatalf("标记已读失败: %v", err)
	}
	count, _ = repo.CountUnread(context.Background(), child.ID)
	if count != 0 {
		t.Fatalf("未读数未归零: %d", count)
	}

	// 标记已处理
	if err := repo.MarkAsHandled(context.Background(), alert.ID, 1, "已联系家长"); err != nil {
		t.Fatalf("标记已处理失败: %v", err)
	}
	got, err := repo.GetByID(context.Background(), alert.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.HandleRemark == nil || *got.HandleRemark != "已联系家长" {
		t.Fatalf("处理备注未落库: %v", got.HandleRemark)
	}
}

// TestEmotionLogRepository 情绪日记仓储。
func TestEmotionLogRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewEmotionLogRepository(db)
	child := makeChild(t, db, "emotion_child")

	now := time.Now()
	log := &entity.EmotionLogDOEntity{
		ChildID:      child.ID,
		DeviceID:     1,
		LogDate:      now.Truncate(24 * time.Hour),
		LogTime:      "10:30:00",
		EmotionType:  entity.EmotionTypeHappy,
		EmotionColor: "#FFD700",
		HasAlert:     true,
	}
	if err := repo.Create(context.Background(), log); err != nil {
		t.Fatalf("创建情绪日志失败: %v", err)
	}
	if log.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	// 按儿童+日期查询
	got, err := repo.GetByChildIDAndDate(context.Background(), child.ID, now.Truncate(24*time.Hour))
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.EmotionType != entity.EmotionTypeHappy {
		t.Fatalf("情绪类型不匹配: %v", got.EmotionType)
	}

	// 最新一条
	latest, err := repo.GetLatest(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("查询最新失败: %v", err)
	}
	if latest.ID != log.ID {
		t.Fatalf("最新记录 ID 不匹配: %d vs %d", latest.ID, log.ID)
	}

	// 未读预警
	alerts, err := repo.GetUnviewedAlerts(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("查询未读预警失败: %v", err)
	}
	if len(alerts) != 1 {
		t.Fatalf("未读预警数不匹配: %d", len(alerts))
	}

	// 标记家长已查看
	if err := repo.MarkParentViewed(context.Background(), log.ID); err != nil {
		t.Fatalf("标记已查看失败: %v", err)
	}
	got, _ = repo.GetByID(context.Background(), log.ID)
	if !got.ParentViewed {
		t.Fatal("ParentViewed 未更新")
	}
}

// TestChatSessionRepository 会话仓储。
func TestChatSessionRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewChatSessionRepository(db)
	child := makeChild(t, db, "session_child")
	device := makeDevice(t, db, child, "SN-SESSION-001")

	session := &entity.ChatSessionDOEntity{
		ChildID:  child.ID,
		DeviceID: device.ID,
		Title:    strPtr("睡前聊天"),
	}
	if err := repo.Create(context.Background(), session); err != nil {
		t.Fatalf("创建会话失败: %v", err)
	}
	if session.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	got, err := repo.GetByID(context.Background(), session.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.Title == nil || *got.Title != "睡前聊天" {
		t.Fatalf("标题不匹配: %v", got.Title)
	}

	sessions, err := repo.GetByChildID(context.Background(), child.ID, 10)
	if err != nil {
		t.Fatalf("按儿童查询失败: %v", err)
	}
	if len(sessions) != 1 {
		t.Fatalf("会话数不匹配: %d", len(sessions))
	}
}

// TestChatMessageRepository 消息仓储。
func TestChatMessageRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	sessionRepo := repository.NewChatSessionRepository(db)
	msgRepo := repository.NewChatMessageRepository(db)
	child := makeChild(t, db, "msg_child")
	device := makeDevice(t, db, child, "SN-MSG-001")

	session := &entity.ChatSessionDOEntity{ChildID: child.ID, DeviceID: device.ID, Title: strPtr("测试会话")}
	if err := sessionRepo.Create(context.Background(), session); err != nil {
		t.Fatalf("创建会话失败: %v", err)
	}

	msg := &entity.ChatMessageDOEntity{
		SessionID: session.ID,
		Role:      entity.MessageRoleUser,
		Content:   "你好呀",
	}
	if err := msgRepo.Create(context.Background(), msg); err != nil {
		t.Fatalf("创建消息失败: %v", err)
	}
	if msg.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	msgs, err := msgRepo.GetBySessionID(context.Background(), session.ID, 10, 0)
	if err != nil {
		t.Fatalf("按会话查询失败: %v", err)
	}
	if len(msgs) != 1 {
		t.Fatalf("消息数不匹配: %d", len(msgs))
	}
}

// TestFeedbackRepository 反馈仓储。
func TestFeedbackRepository(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewFeedbackRepository(db)
	user := makeUser(t, db, "feedback_user")

	fb := &entity.FeedbackDOEntity{
		UserID:  &user.ID,
		Type:    entity.FeedbackTypeFeature,
		Content: "希望增加更多故事",
		Source:  entity.FeedbackSourceApp,
	}
	if err := repo.Create(context.Background(), fb); err != nil {
		t.Fatalf("创建反馈失败: %v", err)
	}
	if fb.ID == 0 {
		t.Fatal("创建后未回填 ID")
	}

	got, err := repo.GetByID(context.Background(), fb.ID)
	if err != nil {
		t.Fatalf("查询失败: %v", err)
	}
	if got.Content != "希望增加更多故事" {
		t.Fatalf("内容不匹配: %s", got.Content)
	}
}

func TestUniqueConstraints(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewDeviceRepository(db)

	device := &entity.DeviceDOEntity{
		DeviceSN: "SN-UNIQUE-TEST",
		Status:   entity.DeviceStatusNormal,
	}
	if err := repo.Create(context.Background(), device); err != nil {
		t.Fatalf("创建设备失败: %v", err)
	}

	dup := &entity.DeviceDOEntity{
		DeviceSN: "SN-UNIQUE-TEST",
		Status:   entity.DeviceStatusNormal,
	}
	if err := repo.Create(context.Background(), dup); err == nil {
		t.Fatal("重复 SN 应被唯一约束拒绝")
	}
}

// TestChildPointsAutoCreatedByTrigger 插入儿童后数据库应自动创建积分账户。
func TestChildPointsAutoCreatedByTrigger(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewChildPointsRepository(db)
	child := makeChild(t, db, "auto_points_child")

	// 触发器应已建好积分账户
	got, err := repo.GetByChildID(context.Background(), child.ID)
	if err != nil {
		t.Fatalf("积分账户未自动创建: %v", err)
	}
	if got.TotalPoints != 0 || got.UsedPoints != 0 {
		t.Fatalf("初始积分应�� 0: %+v", got)
	}
}

// TestChildPointsUniqueChildID 积分账户每个儿童唯一。
func TestChildPointsUniqueChildID(t *testing.T) {
	db := newIntegrationDB(t)
	truncateAll(t, db)

	repo := repository.NewChildPointsRepository(db)
	child := makeChild(t, db, "uniq_points_child")

	// 触发器已建好账户，再建一次应被唯一约束拒绝
	dup := &entity.ChildPointsDOEntity{ChildID: child.ID}
	if err := repo.Create(context.Background(), dup); err == nil {
		t.Fatal("重复 child_id 应被唯一约束拒绝")
	}
}
