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

// newChildService 创建带 mock DB 的儿童档案 Service。
func newChildService(t *testing.T) (*service.ChildInfoService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewChildInfoService(
		repository.NewChildInfoRepository(mock.GORM),
		repository.NewChildPointsRepository(mock.GORM),
	), mock
}

// newDeviceService 创建带 mock DB 的设备 Service。
func newDeviceService(t *testing.T) (*service.DeviceService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewDeviceService(repository.NewDeviceRepository(mock.GORM)), mock
}

// newEmotionService 创建带 mock DB 的情绪 Service。
func newEmotionService(t *testing.T) (*service.EmotionService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewEmotionService(
		repository.NewEmotionLogRepository(mock.GORM),
		repository.NewEncouragementPhraseRepository(mock.GORM),
		repository.NewChildAlertRepository(mock.GORM),
	), mock
}

// newAlertService 创建带 mock DB 的预警 Service。
func newAlertService(t *testing.T) (*service.ChildAlertService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewChildAlertService(repository.NewChildAlertRepository(mock.GORM)), mock
}

// newSessionService 创建带 mock DB 的会话 Service。
func newSessionService(t *testing.T) (*service.ChatSessionService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewChatSessionService(
		repository.NewChatSessionRepository(mock.GORM),
		repository.NewDeviceRepository(mock.GORM),
	), mock
}

// newMessageService 创建带 mock DB 的消息 Service。
func newMessageService(t *testing.T) (*service.ChatMessageService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewChatMessageService(repository.NewChatMessageRepository(mock.GORM)), mock
}

// newAchievementService 创建带 mock DB 的成就 Service。
func newAchievementService(t *testing.T) (*service.AchievementService, *testutil.MockDB) {
	t.Helper()
	mock := testutil.NewMockDB(t)
	return service.NewAchievementService(
		repository.NewAchievementRepository(mock.GORM),
		repository.NewUserAchievementRepository(mock.GORM),
	), mock
}

// childRow 构造一行 child_info 表数据。
func childRow(id, userID int64, name string) []driver.Value {
	return []driver.Value{
		id, userID, name, nil, nil, nil, nil,
		entity.PreferredVoiceGentle, "小伴小伴", true, entity.ChildStatusNormal, nil,
		time.Now(), nil, time.Now(), nil, nil,
	}
}

// TestCreateChildInvalidUserID 家长ID非法应报错。
func TestCreateChildInvalidUserID(t *testing.T) {
	svc, mock := newChildService(t)

	_, err := svc.CreateChild(context.Background(), &service.ChildCreateReq{
		UserID:    0,
		ChildName: "小明",
	})
	if err == nil {
		t.Fatal("家长ID非法应返回错误")
	}
	if !strings.Contains(err.Error(), "用户ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateChildEmptyName 姓名为空应报错。
func TestCreateChildEmptyName(t *testing.T) {
	svc, mock := newChildService(t)

	_, err := svc.CreateChild(context.Background(), &service.ChildCreateReq{
		UserID:    1,
		ChildName: "",
	})
	if err == nil {
		t.Fatal("姓名为空应返回错误")
	}
	if !strings.Contains(err.Error(), "儿童姓名不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateChildNameTooLong 姓名超长应报错。
func TestCreateChildNameTooLong(t *testing.T) {
	svc, mock := newChildService(t)

	_, err := svc.CreateChild(context.Background(), &service.ChildCreateReq{
		UserID:    1,
		ChildName: strings.Repeat("小", 31),
	})
	if err == nil {
		t.Fatal("姓名超长应返回错误")
	}
	if !strings.Contains(err.Error(), "长度不能超过30") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateChildLimitReached 每个家长最多 10 个儿童档案。
func TestCreateChildLimitReached(t *testing.T) {
	svc, mock := newChildService(t)

	mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "child_info"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(10)}))

	_, err := svc.CreateChild(context.Background(), &service.ChildCreateReq{
		UserID:    1,
		ChildName: "小明",
	})
	if err == nil {
		t.Fatal("超过 10 个儿童档案应返回错误")
	}
	if !strings.Contains(err.Error(), "最多创建10个儿童档案") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateChildSuccess 创建儿童成功，应写入默认音色与唤醒词。
func TestCreateChildSuccess(t *testing.T) {
	svc, mock := newChildService(t)

	mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "child_info"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(2)}))
	mock.ExpectQueryLoose(`INSERT INTO child_info`).
		WillReturnRows(testutil.Rows([]string{"id"},
			[]driver.Value{int64(1)}))

	child, err := svc.CreateChild(context.Background(), &service.ChildCreateReq{
		UserID:    1,
		ChildName: "小明",
	})
	if err != nil {
		t.Fatalf("创建儿童失败: %v", err)
	}
	if child.Status != entity.ChildStatusNormal {
		t.Fatalf("默认状态应为正常, 实际 %d", child.Status)
	}
	if child.PreferredVoice != entity.PreferredVoiceGentle {
		t.Fatalf("默认音色应为温柔姐姐, 实际 %d", child.PreferredVoice)
	}
	if child.WakeWord != "小伴小伴" {
		t.Fatalf("默认唤醒词不匹配: %s", child.WakeWord)
	}
	if !child.EmotionAlertEnabled {
		t.Fatal("默认应开启情绪预警")
	}
	mock.AssertExpectations()
}

// TestUpdateChildNotFound 更新不存在的儿童应报错。
func TestUpdateChildNotFound(t *testing.T) {
	svc, mock := newChildService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows([]string{"id"}))

	err := svc.UpdateChild(context.Background(), &service.ChildUpdateReq{
		ID:        999,
		ChildName: testutil.StringPtr("小红"),
	})
	if err == nil {
		t.Fatal("儿童档案不存在应返回错误")
	}
	if !strings.Contains(err.Error(), "儿童档案不存在") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestUpdateChildEmptyName 更新时姓名为空应报错。
func TestUpdateChildEmptyName(t *testing.T) {
	svc, mock := newChildService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE id`).
		WillReturnRows(testutil.Rows(
			[]string{"id", "user_id", "child_name", "birth_date", "gender", "avatar",
				"personality", "preferred_voice", "wake_word", "emotion_alert_enabled",
				"status", "ext_data", "created_at", "created_by", "updated_at", "updated_by", "deleted_at"},
			childRow(1, 1, "小明")))

	err := svc.UpdateChild(context.Background(), &service.ChildUpdateReq{
		ID:        1,
		ChildName: testutil.StringPtr(""),
	})
	if err == nil {
		t.Fatal("姓名为空应返回错误")
	}
	if !strings.Contains(err.Error(), "儿童姓名不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestGetUserChildren 查询家长的儿童列表。
func TestGetUserChildren(t *testing.T) {
	svc, mock := newChildService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "child_info" WHERE user_id`).
		WillReturnRows(testutil.Rows(
			[]string{"id", "user_id", "child_name", "birth_date", "gender", "avatar",
				"personality", "preferred_voice", "wake_word", "emotion_alert_enabled",
				"status", "ext_data", "created_at", "created_by", "updated_at", "updated_by", "deleted_at"},
			childRow(1, 1, "小明"),
			childRow(2, 1, "小红")))

	children, err := svc.GetUserChildren(context.Background(), 1)
	if err != nil {
		t.Fatalf("查询儿童失败: %v", err)
	}
	if len(children) != 2 {
		t.Fatalf("儿童数量不匹配: 期望 2, 实际 %d", len(children))
	}
	mock.AssertExpectations()
}

// TestRegisterDeviceEmptySN 设备序列号为空应报错。
func TestRegisterDeviceEmptySN(t *testing.T) {
	svc, mock := newDeviceService(t)

	_, err := svc.RegisterDevice(context.Background(), &service.DeviceRegisterReq{
		DeviceSN: "",
	})
	if err == nil {
		t.Fatal("设备序列号为空应返回错误")
	}
	if !strings.Contains(err.Error(), "设备序列号不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRegisterDeviceDuplicateSN 序列号已存在应报错。
func TestRegisterDeviceDuplicateSN(t *testing.T) {
	svc, mock := newDeviceService(t)

	mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "devices"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(1)}))

	_, err := svc.RegisterDevice(context.Background(), &service.DeviceRegisterReq{
		DeviceSN: "SN-001",
	})
	if err == nil {
		t.Fatal("重复序列号应返回错误")
	}
	if !strings.Contains(err.Error(), "设备序列号已存在") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRegisterDeviceSuccess 注册设备成功，应填充默认名称与类型。
func TestRegisterDeviceSuccess(t *testing.T) {
	svc, mock := newDeviceService(t)

	mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "devices"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(0)}))
	mock.ExpectQueryLoose(`INSERT INTO devices`).
		WillReturnRows(testutil.Rows([]string{"id"},
			[]driver.Value{int64(1)}))

	device, err := svc.RegisterDevice(context.Background(), &service.DeviceRegisterReq{
		DeviceSN: "SN-001",
	})
	if err != nil {
		t.Fatalf("注册设备失败: %v", err)
	}
	if device.DeviceName == nil || *device.DeviceName != "小玩偶" {
		t.Fatalf("默认设备名不匹配: %v", device.DeviceName)
	}
	if device.DeviceType == nil || *device.DeviceType != "plush_toy" {
		t.Fatalf("默认设备类型不匹配: %v", device.DeviceType)
	}
	if device.IsOnline != entity.DeviceOffline {
		t.Fatal("新设备应为离线状态")
	}
	if !device.AutoModeSwitch {
		t.Fatal("新设备应默认开启自动切换")
	}
	mock.AssertExpectations()
}

// TestBindDeviceScrapped 报废设备不可绑定。
func TestBindDeviceScrapped(t *testing.T) {
	svc, mock := newDeviceService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "devices" WHERE id`).
		WillReturnRows(testutil.Rows(
			[]string{"id", "device_sn", "device_name", "device_type", "status", "is_online",
				"current_mode", "auto_mode_switch", "vision_enable", "vision_remind_hunch",
				"vision_remind_low_head", "vision_remind_lie_phone", "vision_duration_threshold",
				"user_id", "child_id", "firmware_version", "ai_persona", "ext_data",
				"created_at", "created_by", "updated_at", "updated_by", "deleted_at"},
			[]driver.Value{int64(1), "SN-001", "小玩偶", "plush_toy",
				entity.DeviceStatusScrapped, entity.DeviceOffline,
				entity.DeviceModeDaytime, true, 0, 0, 0, 0, nil,
				nil, nil, nil, nil, nil,
				time.Now(), nil, time.Now(), nil, nil}))

	err := svc.BindDevice(context.Background(), 1, 1, 1, 1)
	if err == nil {
		t.Fatal("报废设备应返回错误")
	}
	if !strings.Contains(err.Error(), "设备已报废") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestBindDeviceSuccess 绑定设备成功。
func TestBindDeviceSuccess(t *testing.T) {
	svc, mock := newDeviceService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "devices" WHERE id`).
		WillReturnRows(testutil.Rows(
			[]string{"id", "device_sn", "device_name", "device_type", "status", "is_online",
				"current_mode", "auto_mode_switch", "vision_enable", "vision_remind_hunch",
				"vision_remind_low_head", "vision_remind_lie_phone", "vision_duration_threshold",
				"user_id", "child_id", "firmware_version", "ai_persona", "ext_data",
				"created_at", "created_by", "updated_at", "updated_by", "deleted_at"},
			[]driver.Value{int64(1), "SN-001", "小玩偶", "plush_toy",
				entity.DeviceStatusNormal, entity.DeviceOffline,
				entity.DeviceModeDaytime, true, 0, 0, 0, 0, nil,
				nil, nil, nil, nil, nil,
				time.Now(), nil, time.Now(), nil, nil}))
	mock.ExpectExecLoose(`UPDATE "devices"`).
		WillReturnResult(sqlmock.NewResult(0, 1))

	err := svc.BindDevice(context.Background(), 1, 1, 1, 1)
	if err != nil {
		t.Fatalf("绑定设备失败: %v", err)
	}
	mock.AssertExpectations()
}

// TestRecordEmotionInvalidChildID 儿童ID非法应报错。
func TestRecordEmotionInvalidChildID(t *testing.T) {
	svc, mock := newEmotionService(t)

	_, err := svc.RecordEmotion(context.Background(), &service.EmotionRecordReq{
		ChildID:     0,
		DeviceID:    1,
		EmotionType: 1,
	})
	if err == nil {
		t.Fatal("儿童ID非法应返回错误")
	}
	if !strings.Contains(err.Error(), "儿童ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRecordEmotionInvalidDeviceID 设备ID非法应报错。
func TestRecordEmotionInvalidDeviceID(t *testing.T) {
	svc, mock := newEmotionService(t)

	_, err := svc.RecordEmotion(context.Background(), &service.EmotionRecordReq{
		ChildID:     100,
		DeviceID:    0,
		EmotionType: 1,
	})
	if err == nil {
		t.Fatal("设备ID非法应返回错误")
	}
	if !strings.Contains(err.Error(), "设备ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRecordEmotionDuplicate 今日已记录情绪应报错。
func TestRecordEmotionDuplicate(t *testing.T) {
	svc, mock := newEmotionService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "emotion_log" WHERE`).
		WillReturnRows(testutil.Rows([]string{"id", "child_id", "device_id", "log_date",
			"log_time", "emotion_type", "emotion_color"},
			[]driver.Value{int64(1), int64(100), int64(1), time.Now(),
				"10:00:00", 1, "#4CAF50"}))

	_, err := svc.RecordEmotion(context.Background(), &service.EmotionRecordReq{
		ChildID:     100,
		DeviceID:    1,
		EmotionType: 1,
	})
	if err == nil {
		t.Fatal("今日已记录情绪应返回错误")
	}
	if !strings.Contains(err.Error(), "今日已记录情绪") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestRecordEmotionHappyNoAlert 记录开心情绪不应触发预警。
func TestRecordEmotionHappyNoAlert(t *testing.T) {
	svc, mock := newEmotionService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "emotion_log" WHERE`).
		WillReturnRows(testutil.Rows([]string{"id"}))
	// 激励语查询（无结果则使用默认文案）
	mock.ExpectQueryLoose(`SELECT \* FROM "encouragement_phrase"`).
		WillReturnRows(testutil.Rows([]string{"id", "phrase"}))
	mock.ExpectQueryLoose(`INSERT INTO "emotion_log"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	log, err := svc.RecordEmotion(context.Background(), &service.EmotionRecordReq{
		ChildID:     100,
		DeviceID:    1,
		EmotionType: int(entity.EmotionTypeHappy),
	})
	if err != nil {
		t.Fatalf("记录情绪失败: %v", err)
	}
	if log.HasAlert {
		t.Fatal("开心情绪不应触发预警")
	}
	if log.EmotionColor != string(entity.EmotionColorGreen) {
		t.Fatalf("情绪颜色不匹配: 期望 %s, 实际 %s", entity.EmotionColorGreen, log.EmotionColor)
	}
	mock.AssertExpectations()
}

// TestRecordEmotionAngryTriggersAlert 记录生气情绪应触发预警并写入预警表。
func TestRecordEmotionAngryTriggersAlert(t *testing.T) {
	svc, mock := newEmotionService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "emotion_log"`).
		WillReturnRows(testutil.Rows([]string{"id"}))
	mock.ExpectQueryLoose(`SELECT \* FROM "encouragement_phrase"`).
		WillReturnRows(testutil.Rows([]string{"id", "phrase"}))
	mock.ExpectQueryLoose(`INSERT INTO "emotion_log"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))
	// 触发预警 -> 写入 child_alert
	mock.ExpectQueryLoose(`INSERT INTO "child_alert"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	log, err := svc.RecordEmotion(context.Background(), &service.EmotionRecordReq{
		ChildID:     100,
		DeviceID:    1,
		EmotionType: int(entity.EmotionTypeAngry),
	})
	if err != nil {
		t.Fatalf("记录情绪失败: %v", err)
	}
	if !log.HasAlert {
		t.Fatal("生气情绪应触发预警")
	}
	if log.EmotionColor != string(entity.EmotionColorRed) {
		t.Fatalf("情绪颜色不匹配: 期望 %s, 实际 %s", entity.EmotionColorRed, log.EmotionColor)
	}
	mock.AssertExpectations()
}

// TestCreateAlertInvalidFields 预警必填字段校验。
func TestCreateAlertInvalidFields(t *testing.T) {
	svc, mock := newAlertService(t)

	cases := []struct {
		name    string
		req     service.AlertCreateReq
		wantErr string
	}{
		{
			name:    "儿童ID为空",
			req:     service.AlertCreateReq{ChildID: 0, DeviceID: 1, AlertType: "X", AlertTitle: "t", AlertContent: "c"},
			wantErr: "儿童ID不能为空",
		},
		{
			name:    "设备ID为空",
			req:     service.AlertCreateReq{ChildID: 100, DeviceID: 0, AlertType: "X", AlertTitle: "t", AlertContent: "c"},
			wantErr: "设备ID不能为空",
		},
		{
			name:    "类型为空",
			req:     service.AlertCreateReq{ChildID: 100, DeviceID: 1, AlertTitle: "t", AlertContent: "c"},
			wantErr: "预警类型不能为空",
		},
		{
			name:    "标题为空",
			req:     service.AlertCreateReq{ChildID: 100, DeviceID: 1, AlertType: "X", AlertContent: "c"},
			wantErr: "预警标题不能为空",
		},
		{
			name:    "内容为空",
			req:     service.AlertCreateReq{ChildID: 100, DeviceID: 1, AlertType: "X", AlertTitle: "t"},
			wantErr: "预警内容不能为空",
		},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			_, err := svc.CreateAlert(context.Background(), &c.req)
			if err == nil {
				t.Fatal("应返回错误")
			}
			if !strings.Contains(err.Error(), c.wantErr) {
				t.Fatalf("错误信息不匹配: 期望包含 %q, 实际 %v", c.wantErr, err)
			}
		})
	}
	mock.AssertExpectations()
}

// TestCreateAlertSuccess 创建预警成功。
func TestCreateAlertSuccess(t *testing.T) {
	svc, mock := newAlertService(t)

	mock.ExpectQueryLoose(`INSERT INTO "child_alert"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	alert, err := svc.CreateAlert(context.Background(), &service.AlertCreateReq{
		ChildID:      100,
		DeviceID:     1,
		AlertType:    entity.AlertTypePostureWarning,
		AlertLevel:   entity.AlertLevelWarning,
		AlertTitle:   "坐姿提醒",
		AlertContent: "检测到趴着写字",
	})
	if err != nil {
		t.Fatalf("创建预警失败: %v", err)
	}
	if alert.IsRead {
		t.Fatal("新预警应为未读状态")
	}
	if alert.IsHandled {
		t.Fatal("新预警应为未处理状态")
	}
	mock.AssertExpectations()
}

// TestMarkAsReadNotFound 标记已读时记录不存在应报错。
func TestMarkAsReadNotFound(t *testing.T) {
	svc, mock := newAlertService(t)

	mock.ExpectQueryLoose(`SELECT \* FROM "child_alert" WHERE id`).
		WillReturnRows(testutil.Rows([]string{"id"}))

	err := svc.MarkAsRead(context.Background(), 999)
	if err == nil {
		t.Fatal("预警记录不存在应返回错误")
	}
	if !strings.Contains(err.Error(), "预警记录不存在") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateSessionInvalidFields 会话必填字段校验。
func TestCreateSessionInvalidFields(t *testing.T) {
	svc, mock := newSessionService(t)

	_, err := svc.CreateSession(context.Background(), &service.SessionCreateReq{
		DeviceID: 0,
		ChildID:  100,
	})
	if err == nil {
		t.Fatal("设备ID为空应返回错误")
	}
	if !strings.Contains(err.Error(), "设备ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}

	_, err = svc.CreateSession(context.Background(), &service.SessionCreateReq{
		DeviceID: 1,
		ChildID:  0,
	})
	if err == nil {
		t.Fatal("儿童ID为空应返回错误")
	}
	if !strings.Contains(err.Error(), "儿童ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCreateSessionSuccess 创建会话成功。
func TestCreateSessionSuccess(t *testing.T) {
	svc, mock := newSessionService(t)

	mock.ExpectQueryLoose(`INSERT INTO "chat_session"`).
		WillReturnRows(testutil.Rows([]string{"id", "created_at", "updated_at"},
			[]driver.Value{int64(1), time.Now(), time.Now()}))

	session, err := svc.CreateSession(context.Background(), &service.SessionCreateReq{
		DeviceID: 1,
		ChildID:  100,
		Title:    testutil.StringPtr("睡前对话"),
	})
	if err != nil {
		t.Fatalf("创建会话失败: %v", err)
	}
	if session.ChildID != 100 || session.DeviceID != 1 {
		t.Fatalf("会话数据不匹配: %+v", session)
	}
	mock.AssertExpectations()
}

// TestSendMessageInvalidFields 消息必填字段校验。
func TestSendMessageInvalidFields(t *testing.T) {
	svc, mock := newMessageService(t)

	_, err := svc.SendMessage(context.Background(), &service.MessageCreateReq{
		SessionID: 0,
		Role:      "user",
		Content:   "你好",
	})
	if err == nil {
		t.Fatal("会话ID为空应返回错误")
	}
	if !strings.Contains(err.Error(), "会话ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}

	_, err = svc.SendMessage(context.Background(), &service.MessageCreateReq{
		SessionID: 1,
		Content:   "你好",
	})
	if err == nil {
		t.Fatal("角色为空应返回错误")
	}
	if !strings.Contains(err.Error(), "消息角色不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}

	_, err = svc.SendMessage(context.Background(), &service.MessageCreateReq{
		SessionID: 1,
		Role:      "user",
	})
	if err == nil {
		t.Fatal("内容为空应返回错误")
	}
	if !strings.Contains(err.Error(), "消息内容不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestBatchSendMessagesEmpty 批量消息为空应报错。
func TestBatchSendMessagesEmpty(t *testing.T) {
	svc, mock := newMessageService(t)

	err := svc.BatchSendMessages(context.Background(), nil)
	if err == nil {
		t.Fatal("空消息列表应返回错误")
	}
	if !strings.Contains(err.Error(), "消息列表不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestBatchSendMessagesTooMany 批量消息超过 100 条应报错。
func TestBatchSendMessagesTooMany(t *testing.T) {
	svc, mock := newMessageService(t)

	messages := make([]*entity.ChatMessageDOEntity, 101)
	for i := range messages {
		messages[i] = &entity.ChatMessageDOEntity{
			SessionID: 1,
			Role:      "user",
			Content:   "你好",
		}
	}

	err := svc.BatchSendMessages(context.Background(), messages)
	if err == nil {
		t.Fatal("超过 100 条应返回错误")
	}
	if !strings.Contains(err.Error(), "不能超过100条") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestBatchSendMessagesInvalidItem 批量消息中存在非法项应报错。
func TestBatchSendMessagesInvalidItem(t *testing.T) {
	svc, mock := newMessageService(t)

	err := svc.BatchSendMessages(context.Background(), []*entity.ChatMessageDOEntity{
		{SessionID: 1, Role: "user", Content: "你好"},
		{SessionID: 0, Role: "user", Content: "非法"},
	})
	if err == nil {
		t.Fatal("含非法项应返回错误")
	}
	if !strings.Contains(err.Error(), "会话ID不能为空") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}

// TestCountUnreadAchievements 统计未查看成就数量。
func TestCountUnreadAchievements(t *testing.T) {
	svc, mock := newAchievementService(t)

	mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "user_achievement"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(3)}))

	count, err := svc.CountUnviewed(context.Background(), 100)
	if err != nil {
		t.Fatalf("统计失败: %v", err)
	}
	if count != 3 {
		t.Fatalf("数量不匹配: 期望 3, 实际 %d", count)
	}
	mock.AssertExpectations()
}

// TestUnlockAchievementAlreadyExists 成就已解锁应报错。
func TestUnlockAchievementAlreadyExists(t *testing.T) {
	svc, mock := newAchievementService(t)

	mock.ExpectQueryLoose(`SELECT count\(\*\) FROM "user_achievement"`).
		WillReturnRows(testutil.Rows([]string{"count"}, []driver.Value{int64(1)}))

	_, err := svc.UnlockAchievement(context.Background(), 100, 1)
	if err == nil {
		t.Fatal("成就已解锁应返回错误")
	}
	if !strings.Contains(err.Error(), "成就已解锁") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
	mock.AssertExpectations()
}
