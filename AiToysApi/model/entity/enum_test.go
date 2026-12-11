package entity_test

import (
	"testing"

	"aitoys/aitoysapi/model/entity"
)

// TestEmotionTypeDesc 情绪类型中文描述。
func TestEmotionTypeDesc(t *testing.T) {
	cases := []struct {
		emotion entity.EmotionType
		want    string
	}{
		{entity.EmotionTypeHappy, "开心"},
		{entity.EmotionTypeCalm, "平静"},
		{entity.EmotionTypeSad, "难过"},
		{entity.EmotionTypeAngry, "生气"},
		{entity.EmotionTypeFear, "害怕"},
		{entity.EmotionType(99), "未知"},
		{entity.EmotionType(0), "未知"},
	}

	for _, c := range cases {
		if got := c.emotion.Desc(); got != c.want {
			t.Fatalf("情绪 %d 描述不匹配: 期望 %q, 实际 %q", c.emotion, c.want, got)
		}
	}
}

// TestEmotionTypeGetByCode 按数值取情绪类型。
func TestEmotionTypeGetByCode(t *testing.T) {
	if got := entity.EmotionTypeHappy.GetByCode(1); got != entity.EmotionTypeHappy {
		t.Fatalf("GetByCode 不匹配: %v", got)
	}
	if got := entity.EmotionTypeHappy.GetByCode(99); got != entity.EmotionType(99) {
		t.Fatalf("未知编码应原样返回: %v", got)
	}
}

// TestEmotionColorGetByEmotionType 情绪类型到颜色的映射。
func TestEmotionColorGetByEmotionType(t *testing.T) {
	cases := []struct {
		emotion entity.EmotionType
		want    entity.EmotionColor
	}{
		{entity.EmotionTypeHappy, entity.EmotionColorGreen},
		{entity.EmotionTypeCalm, entity.EmotionColorBlue},
		{entity.EmotionTypeSad, entity.EmotionColorYellow},
		{entity.EmotionTypeAngry, entity.EmotionColorRed},
		{entity.EmotionTypeFear, entity.EmotionColorPurple},
		{entity.EmotionType(99), ""},
	}

	for _, c := range cases {
		if got := entity.EmotionColorGreen.GetByEmotionType(c.emotion); got != c.want {
			t.Fatalf("情绪 %d 颜色不匹配: 期望 %q, 实际 %q", c.emotion, c.want, got)
		}
	}
}

// TestHabitTaskStatusDesc 任务状态中文描述。
func TestHabitTaskStatusDesc(t *testing.T) {
	cases := []struct {
		status entity.HabitTaskStatus
		want   string
	}{
		{entity.HabitTaskStatusNormal, "正常启用"},
		{entity.HabitTaskStatusPaused, "临时暂停"},
		{entity.HabitTaskStatusCancelled, "作废"},
		{entity.HabitTaskStatus(99), "未知"},
	}

	for _, c := range cases {
		if got := c.status.Desc(); got != c.want {
			t.Fatalf("状态 %d 描述不匹配: 期望 %q, 实际 %q", c.status, c.want, got)
		}
	}
}

// TestRepeatTypeDesc 重复类型中文描述。
func TestRepeatTypeDesc(t *testing.T) {
	cases := []struct {
		repeat entity.RepeatType
		want   string
	}{
		{entity.RepeatTypeDaily, "每天"},
		{entity.RepeatTypeWeekly, "每周"},
		{entity.RepeatTypeMonthly, "每月"},
		{entity.RepeatType(99), "未知"},
	}

	for _, c := range cases {
		if got := c.repeat.Desc(); got != c.want {
			t.Fatalf("重复类型 %d 描述不匹配: 期望 %q, 实际 %q", c.repeat, c.want, got)
		}
	}
}

// TestGameModeDesc 游戏模式中文描述。
func TestGameModeDesc(t *testing.T) {
	cases := []struct {
		mode entity.GameMode
		want string
	}{
		{entity.GameModeCountdown, "倒计时"},
		{entity.GameModeQuiz, "问答"},
		{entity.GameModeRhythm, "节奏"},
		{entity.GameMode("unknown"), "未知"},
	}

	for _, c := range cases {
		if got := c.mode.Desc(); got != c.want {
			t.Fatalf("游戏模式 %q 描述不匹配: 期望 %q, 实际 %q", c.mode, c.want, got)
		}
	}
}

// TestGameModeGetByCode 按字符串取游戏模式。
func TestGameModeGetByCode(t *testing.T) {
	if got := entity.GameModeQuiz.GetByCode("quiz"); got != entity.GameModeQuiz {
		t.Fatalf("GetByCode 不匹配: %v", got)
	}
}

// TestChildStatusDesc 儿童档案状态中文描述。
func TestChildStatusDesc(t *testing.T) {
	cases := []struct {
		status entity.ChildStatus
		want   string
	}{
		{entity.ChildStatusNormal, "正常"},
		{entity.ChildStatusPaused, "临时停用"},
		{entity.ChildStatusArchived, "归档"},
		{entity.ChildStatus(99), "未知"},
	}

	for _, c := range cases {
		if got := c.status.Desc(); got != c.want {
			t.Fatalf("状态 %d 描述不匹配: 期望 %q, 实际 %q", c.status, c.want, got)
		}
	}
}

// TestChildGenderDesc 儿童性别中文描述。
func TestChildGenderDesc(t *testing.T) {
	cases := []struct {
		gender entity.ChildGender
		want   string
	}{
		{entity.ChildGenderMale, "男"},
		{entity.ChildGenderFemale, "女"},
		{entity.ChildGenderOther, "其他"},
		{entity.ChildGender(99), "未知"},
	}

	for _, c := range cases {
		if got := c.gender.Desc(); got != c.want {
			t.Fatalf("性别 %d 描述不匹配: 期望 %q, 实际 %q", c.gender, c.want, got)
		}
	}
}

// TestPreferredVoiceDesc 偏好音色中文描述。
func TestPreferredVoiceDesc(t *testing.T) {
	cases := []struct {
		voice entity.PreferredVoice
		want  string
	}{
		{entity.PreferredVoiceGentle, "温柔姐姐"},
		{entity.PreferredVoiceBear, "憨厚小熊"},
		{entity.PreferredVoice(99), "未知"},
	}

	for _, c := range cases {
		if got := c.voice.Desc(); got != c.want {
			t.Fatalf("音色 %d 描述不匹配: 期望 %q, 实际 %q", c.voice, c.want, got)
		}
	}
}

// TestChildStatusPtr 状态指针辅助函数。
func TestChildStatusPtr(t *testing.T) {
	ptr := entity.ChildStatusPtr(entity.ChildStatusPaused)
	if ptr == nil || *ptr != entity.ChildStatusPaused {
		t.Fatalf("指针值不匹配: %v", ptr)
	}

	// 值接收者的 Ptr 应返回副本地址，值仍正确
	v := entity.ChildStatusNormal
	vp := v.Ptr()
	if vp == nil || *vp != entity.ChildStatusNormal {
		t.Fatalf("Ptr 值不匹配: %v", vp)
	}
}

// TestIntArrayValue 整数数组序列化为 PG 数组字面量。
func TestIntArrayValue(t *testing.T) {
	cases := []struct {
		name string
		arr  entity.IntArray
		want string
	}{
		{"nil", nil, "{}"},
		{"空数组", entity.IntArray{}, "{}"},
		{"单元素", entity.IntArray{1}, "{1}"},
		{"多元素", entity.IntArray{1, 2, 3}, "{1,2,3}"},
		{"含零", entity.IntArray{0, 5}, "{0,5}"},
		{"含负数", entity.IntArray{-1, 2}, "{-1,2}"},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got, err := c.arr.Value()
			if err != nil {
				t.Fatalf("序列化失败: %v", err)
			}
			if got != c.want {
				t.Fatalf("序列化结果不匹配: 期望 %q, 实际 %v", c.want, got)
			}
		})
	}
}

// TestIntArrayScan 整数数组反序列化。
func TestIntArrayScan(t *testing.T) {
	cases := []struct {
		name  string
		input interface{}
		want  entity.IntArray
	}{
		{"nil 输入", nil, nil},
		{"空数组", "{}", entity.IntArray{}},
		{"单元素", "{1}", entity.IntArray{1}},
		{"多元素", "{1,2,3}", entity.IntArray{1, 2, 3}},
		{"含负数", "{-1,2}", entity.IntArray{-1, 2}},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var arr entity.IntArray
			if err := arr.Scan(c.input); err != nil {
				t.Fatalf("反序列化失败: %v", err)
			}
			if len(arr) != len(c.want) {
				t.Fatalf("长度不匹配: 期望 %v, 实际 %v", c.want, arr)
			}
			for i := range arr {
				if arr[i] != c.want[i] {
					t.Fatalf("元素 %d 不匹配: 期望 %v, 实际 %v", i, c.want, arr)
				}
			}
		})
	}
}

// TestIntArrayScanInvalid 非法输入应返回错误。
func TestIntArrayScanInvalid(t *testing.T) {
	cases := []struct {
		name  string
		input interface{}
	}{
		{"非字符串类型", 123},
		{"非法格式", "not-an-array"},
		{"缺少右括号", "{1,2"},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var arr entity.IntArray
			if err := arr.Scan(c.input); err == nil {
				t.Fatal("应返回错误")
			}
		})
	}
}
