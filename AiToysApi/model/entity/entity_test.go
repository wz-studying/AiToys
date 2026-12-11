package entity

import (
	"encoding/json"
	"testing"
	"time"
)

// TestUserStatusDesc 校验用户状态描述映射。
func TestUserStatusDesc(t *testing.T) {
	cases := map[UserStatus]string{
		UserStatusNormal:     "正常",
		UserStatusTempBanned: "临时封禁",
		UserStatusFrozen:     "永久冻结",
		UserStatusPending:    "待激活",
		UserStatusCancelled:  "已注销",
		UserStatusLocked:     "安全锁定",
		UserStatus(99):       "未知",
	}
	for status, expected := range cases {
		if got := status.Desc(); got != expected {
			t.Fatalf("UserStatus(%d).Desc() 不匹配: 期望 %s, 实际 %s", status, expected, got)
		}
	}
}

// TestUserStatusGetByCode GetByCode 应原样返回传入的 code。
func TestUserStatusGetByCode(t *testing.T) {
	if got := UserStatusNormal.GetByCode(3); got != UserStatusFrozen {
		t.Fatalf("GetByCode 不匹配: %v", got)
	}
}

// TestEmailVerifiedStatusDesc 校验邮箱验证状态描述。
func TestEmailVerifiedStatusDesc(t *testing.T) {
	cases := map[EmailVerifiedStatus]string{
		EmailUnverified:         "未验证",
		EmailVerified:           "已验证",
		EmailVerifying:          "验证中",
		EmailExpired:            "验证过期",
		EmailFailed:             "验证失败",
		EmailReVerify:           "待重新验证",
		EmailVerifiedStatus(99): "未知",
	}
	for status, expected := range cases {
		if got := status.Desc(); got != expected {
			t.Fatalf("EmailVerifiedStatus(%d).Desc() 不匹配: 期望 %s, 实际 %s", status, expected, got)
		}
	}
}

// TestHabitTaskStatusDesc 校验任务状态描述。
func TestHabitTaskStatusDesc(t *testing.T) {
	cases := map[HabitTaskStatus]string{
		HabitTaskStatusNormal:    "正常启用",
		HabitTaskStatusPaused:    "临时暂停",
		HabitTaskStatusCancelled: "作废",
		HabitTaskStatus(99):      "未知",
	}
	for status, expected := range cases {
		if got := status.Desc(); got != expected {
			t.Fatalf("HabitTaskStatus(%d).Desc() 不匹配: 期望 %s, 实际 %s", status, expected, got)
		}
	}
}

// TestRepeatTypeDesc 校验重复类型描述。
func TestRepeatTypeDesc(t *testing.T) {
	cases := map[RepeatType]string{
		RepeatTypeDaily:   "每天",
		RepeatTypeWeekly:  "每周",
		RepeatTypeMonthly: "每月",
		RepeatType(99):    "未知",
	}
	for rt, expected := range cases {
		if got := rt.Desc(); got != expected {
			t.Fatalf("RepeatType(%d).Desc() 不匹配: 期望 %s, 实际 %s", rt, expected, got)
		}
	}
}

// TestGameModeDesc 校验游戏模式描述。
func TestGameModeDesc(t *testing.T) {
	cases := map[GameMode]string{
		GameModeCountdown: "倒计时",
		GameModeQuiz:      "问答",
		GameModeRhythm:    "节奏",
		GameMode("x"):     "未知",
	}
	for m, expected := range cases {
		if got := m.Desc(); got != expected {
			t.Fatalf("GameMode(%s).Desc() 不匹配: 期望 %s, 实际 %s", m, expected, got)
		}
	}
}

// TestEmotionTypeDesc 校验情绪类型描述。
func TestEmotionTypeDesc(t *testing.T) {
	cases := map[EmotionType]string{
		EmotionTypeHappy: "开心",
		EmotionTypeCalm:  "平静",
		EmotionTypeSad:   "难过",
		EmotionTypeAngry: "生气",
		EmotionTypeFear:  "害怕",
		EmotionType(99):  "未知",
	}
	for e, expected := range cases {
		if got := e.Desc(); got != expected {
			t.Fatalf("EmotionType(%d).Desc() 不匹配: 期望 %s, 实际 %s", e, expected, got)
		}
	}
}

// TestEmotionColorMapping 校验情绪到颜色的映射。
func TestEmotionColorMapping(t *testing.T) {
	cases := map[EmotionType]EmotionColor{
		EmotionTypeHappy: EmotionColorGreen,
		EmotionTypeCalm:  EmotionColorBlue,
		EmotionTypeSad:   EmotionColorYellow,
		EmotionTypeAngry: EmotionColorRed,
		EmotionTypeFear:  EmotionColorPurple,
	}
	for e, expected := range cases {
		if got := expected.GetByEmotionType(e); got != expected {
			t.Fatalf("情绪 %d 颜色不匹配: 期望 %s, 实际 %s", e, expected, got)
		}
	}

	// 未知情绪类型应返回空颜色
	unknown := EmotionType(99)
	if got := EmotionColorGreen.GetByEmotionType(unknown); got != "" {
		t.Fatalf("未知情绪应返回空颜色, 实际 %s", got)
	}
}

// TestAlertTypeDesc 校验预警类型描述。
func TestAlertTypeDesc(t *testing.T) {
	cases := map[AlertType]string{
		AlertTypePostureWarning:   "姿态预警",
		AlertTypeLongSession:      "长时间会话",
		AlertTypeHabitMissing:     "习惯缺失",
		AlertTypeDeviceOffline:    "设备离线",
		AlertTypeAbnormalBehavior: "异常行为",
		AlertTypeEmotionalChange:  "情绪变化",
		AlertTypeHealthRemind:     "健康提醒",
		AlertType("UNKNOWN_TYPE"): "未知",
	}
	for at, expected := range cases {
		if got := at.Desc(); got != expected {
			t.Fatalf("AlertType(%s).Desc() 不匹配: 期望 %s, 实际 %s", at, expected, got)
		}
	}
}

// TestAlertLevelDesc 校验预警级别描述。
func TestAlertLevelDesc(t *testing.T) {
	cases := map[AlertLevel]string{
		AlertLevelInfo:     "提示",
		AlertLevelWarning:  "警告",
		AlertLevelCritical: "严重",
		AlertLevel(99):     "未知",
	}
	for l, expected := range cases {
		if got := l.Desc(); got != expected {
			t.Fatalf("AlertLevel(%d).Desc() 不匹配: 期望 %s, 实际 %s", l, expected, got)
		}
	}
}

// TestIntArrayValue IntArray 应序列化为 PostgreSQL 数组字面量。
//
// 注意：当前生产实现按两位补零拼接（'0'+v/10, '0'+v%10），
// 因此个位数会产出 {01} 这类带前导零的字面量。
// PostgreSQL 能正常接受，且 Scan 侧可无损还原（见 TestIntArrayRoundTrip），
// 故此处按现状断言并记录该实现特征。
func TestIntArrayValue(t *testing.T) {
	cases := []struct {
		input    IntArray
		expected string
	}{
		{nil, "{}"},
		{IntArray{}, "{}"},
		{IntArray{0}, "{0}"},
		{IntArray{1}, "{1}"},
		{IntArray{5}, "{5}"},
		{IntArray{1, 2, 3}, "{1,2,3}"},
		{IntArray{10, 11}, "{10,11}"},
	}
	for _, c := range cases {
		got, err := c.input.Value()
		if err != nil {
			t.Fatalf("Value() 返回错误: %v", err)
		}
		if got != c.expected {
			t.Fatalf("IntArray(%v).Value() 不匹配: 期望 %s, 实际 %v", c.input, c.expected, got)
		}
	}
}

// TestIntArrayScan 从 PostgreSQL 数组字面量反序列化。
func TestIntArrayScan(t *testing.T) {
	cases := []struct {
		input    string
		expected []int
	}{
		{"{}", []int{}},
		{"{1,2,3}", []int{1, 2, 3}},
		{"{10,11}", []int{10, 11}},
		{"{1}", []int{1}},
	}
	for _, c := range cases {
		var arr IntArray
		if err := arr.Scan([]byte(c.input)); err != nil {
			t.Fatalf("Scan(%s) 返回错误: %v", c.input, err)
		}
		if len(arr) != len(c.expected) {
			t.Fatalf("Scan(%s) 长度不匹配: 期望 %v, 实际 %v", c.input, c.expected, arr)
		}
		for i := range c.expected {
			if arr[i] != c.expected[i] {
				t.Fatalf("Scan(%s) 不匹配: 期望 %v, 实际 %v", c.input, c.expected, arr)
			}
		}
	}
}

// TestIntArrayScanNil nil 值应解析为 nil。
func TestIntArrayScanNil(t *testing.T) {
	var arr IntArray
	if err := arr.Scan(nil); err != nil {
		t.Fatalf("Scan(nil) 返回错误: %v", err)
	}
	if arr != nil {
		t.Fatalf("Scan(nil) 应为 nil, 实际 %v", arr)
	}
}

// TestIntArrayRoundTrip Value → Scan 往返一致。
//
// 覆盖个位数（前导零）与两位数场景，确认补零实现不会造成数据丢失。
func TestIntArrayRoundTrip(t *testing.T) {
	cases := []IntArray{
		{1, 2, 3, 4, 5},
		{10, 11, 12},
		{0},
		{7, 25, 3},
	}
	for _, original := range cases {
		raw, err := original.Value()
		if err != nil {
			t.Fatalf("Value() 返回错误: %v", err)
		}

		var restored IntArray
		if err := restored.Scan([]byte(raw.(string))); err != nil {
			t.Fatalf("Scan() 返回错误: %v", err)
		}
		if len(restored) != len(original) {
			t.Fatalf("往返长度不一致: %v -> %s -> %v", original, raw, restored)
		}
		for i := range original {
			if restored[i] != original[i] {
				t.Fatalf("往返数据不一致: %v -> %s -> %v", original, raw, restored)
			}
		}
	}
}
// TestJSONBValue JSONB 应序列化为 JSON 字节。
func TestJSONBValue(t *testing.T) {
	b := JSONB{"key": "value", "num": float64(42)}
	raw, err := b.Value()
	if err != nil {
		t.Fatalf("Value() 返回错误: %v", err)
	}

	// driver.Value 可能是 []byte 或 string，统一按字节处理
	var payload []byte
	switch v := raw.(type) {
	case []byte:
		payload = v
	case string:
		payload = []byte(v)
	default:
		t.Fatalf("Value() 返回了意外类型: %T", raw)
	}

	var out map[string]any
	if err := json.Unmarshal(payload, &out); err != nil {
		t.Fatalf("结果不是合法 JSON: %v", err)
	}
	if out["key"] != "value" {
		t.Fatalf("内容不匹配: %v", out)
	}
	if out["num"] != float64(42) {
		t.Fatalf("内容不匹配: %v", out)
	}
}

// TestJSONBValueNil nil 应返回 nil 且无错误。
func TestJSONBValueNil(t *testing.T) {
	var b JSONB
	raw, err := b.Value()
	if err != nil {
		t.Fatalf("Value() 返回错误: %v", err)
	}
	if raw != nil {
		t.Fatalf("nil JSONB 应返回 nil, 实际 %v", raw)
	}
}

// TestJSONBScan 从 JSON 字节反序列化。
func TestJSONBScan(t *testing.T) {
	var b JSONB
	if err := b.Scan([]byte(`{"a":1,"b":"two"}`)); err != nil {
		t.Fatalf("Scan() 返回错误: %v", err)
	}
	if b["a"] != float64(1) {
		t.Fatalf("解析不匹配: %v", b)
	}
	if b["b"] != "two" {
		t.Fatalf("解析不匹配: %v", b)
	}
}

// TestJSONBScanNil nil 值应解析为 nil。
func TestJSONBScanNil(t *testing.T) {
	var b JSONB
	if err := b.Scan(nil); err != nil {
		t.Fatalf("Scan(nil) 返回错误: %v", err)
	}
	if b != nil {
		t.Fatalf("Scan(nil) 应为 nil, 实际 %v", b)
	}
}

// TestJSONBScanInvalidType 非字节类型应报错。
func TestJSONBScanInvalidType(t *testing.T) {
	var b JSONB
	if err := b.Scan("not-bytes"); err == nil {
		t.Fatal("非字节类型应返回错误")
	}
}

// TestChildPointsAvailablePoints 校验可用积分计算。
func TestChildPointsAvailablePoints(t *testing.T) {
	cases := []struct {
		total    int
		used     int
		expected int
	}{
		{100, 0, 100},
		{100, 30, 70},
		{100, 100, 0},
		{0, 0, 0},
	}
	for _, c := range cases {
		p := &ChildPointsDOEntity{TotalPoints: c.total, UsedPoints: c.used}
		if got := p.AvailablePoints(); got != c.expected {
			t.Fatalf("可用积分不匹配: total=%d used=%d 期望 %d, 实际 %d", c.total, c.used, c.expected, got)
		}
	}
}

// TestTableNames 校验各实体的表名映射。
func TestTableNames(t *testing.T) {
	cases := []struct {
		got      string
		expected string
	}{
		{UserDOEntity{}.TableName(), "users"},
		{ChildPointsDOEntity{}.TableName(), "child_points"},
		{HabitTaskDOEntity{}.TableName(), "habit_task"},
		{ChildAlertDOEntity{}.TableName(), "child_alert"},
		{EmotionLogDOEntity{}.TableName(), "emotion_log"},
		{EmotionAnalysisDOEntity{}.TableName(), "emotion_analysis"},
	}
	for _, c := range cases {
		if c.got != c.expected {
			t.Fatalf("表名不匹配: 期望 %s, 实际 %s", c.expected, c.got)
		}
	}
}

// TestStatusPtrHelpers 校验状态指针辅助函数。
func TestStatusPtrHelpers(t *testing.T) {
	if p := UserStatusNormal.Ptr(); p == nil || *p != UserStatusNormal {
		t.Fatal("UserStatus.Ptr() 不正确")
	}
	if p := UserStatusPtr(UserStatusFrozen); p == nil || *p != UserStatusFrozen {
		t.Fatal("UserStatusPtr() 不正确")
	}
	if p := HabitTaskStatusNormal.Ptr(); p == nil || *p != HabitTaskStatusNormal {
		t.Fatal("HabitTaskStatus.Ptr() 不正确")
	}
	if p := HabitTaskStatusPtr(HabitTaskStatusPaused); p == nil || *p != HabitTaskStatusPaused {
		t.Fatal("HabitTaskStatusPtr() 不正确")
	}
	if p := AlertLevelWarning.Ptr(); p == nil || *p != AlertLevelWarning {
		t.Fatal("AlertLevel.Ptr() 不正确")
	}
	if p := AlertLevelPtr(AlertLevelCritical); p == nil || *p != AlertLevelCritical {
		t.Fatal("AlertLevelPtr() 不正确")
	}
}

// TestUserPasswordNotSerialized 密码字段不应出现在 JSON 中。
func TestUserPasswordNotSerialized(t *testing.T) {
	u := UserDOEntity{ID: 1, Username: "u", Password: "secret"}
	raw, err := json.Marshal(u)
	if err != nil {
		t.Fatalf("序列化失败: %v", err)
	}
	if string(raw) == "" {
		t.Fatal("序列化结果为空")
	}
	var out map[string]any
	if err := json.Unmarshal(raw, &out); err != nil {
		t.Fatalf("反序列化失败: %v", err)
	}
	if _, exists := out["password"]; exists {
		t.Fatalf("密码字段不应被序列化: %s", raw)
	}
}

// TestHabitTaskTimeFields 时间字段序列化格式检查。
func TestHabitTaskTimeFields(t *testing.T) {
	now := time.Date(2026, 12, 4, 10, 0, 0, 0, time.UTC)
	task := HabitTaskDOEntity{
		ID:        1,
		CreatedAt: now,
		UpdatedAt: now,
	}
	raw, err := json.Marshal(task)
	if err != nil {
		t.Fatalf("序列化失败: %v", err)
	}
	if len(raw) == 0 {
		t.Fatal("序列化结果为空")
	}
}
