package service

import (
	"testing"
	"time"

	"aitoys/aitoysapi/model/entity"
)

func TestAgeInYears(t *testing.T) {
	now := time.Now()
	birth := time.Date(now.Year()-8, now.Month(), now.Day(), 0, 0, 0, 0, time.Local)

	if got := ageInYears(&birth); got != 8 {
		t.Fatalf("周岁计算错误: 期望 8, 实际 %d", got)
	}
	if got := ageInYears(nil); got != 0 {
		t.Fatalf("缺失出生日期应返回 0, 实际 %d", got)
	}
}

func TestCleanChatInput(t *testing.T) {
	cases := map[string]string{
		"  你好   呀 \n": "你好 呀",
		"\t\n  ":       "",
		"abc":          "abc",
	}
	for input, want := range cases {
		if got := cleanChatInput(input); got != want {
			t.Fatalf("cleanChatInput(%q) = %q, 期望 %q", input, got, want)
		}
	}
}

func TestSafeReplyFiltersSensitive(t *testing.T) {
	reply, cat := safeReply("我想玩火")
	if cat != catDanger {
		t.Fatalf("应命中危险行为分类, 实际 %q", cat)
	}
	if reply == "" {
		t.Fatal("命中敏感词后应返回安抚话术")
	}

	reply, cat = safeReply("今天天气不错")
	if cat != "" || reply != "" {
		t.Fatalf("普通内容不应触发过滤, reply=%q cat=%q", reply, cat)
	}
}

func TestRuleReplyUsesContext(t *testing.T) {
	ctx := &AIContext{Points: 120, TaskNames: []string{"看书", "运动"}, CompletedCnt: 1}
	strategy := ruleReplyStrategy{}

	if got := strategy.Reply(ctx, "我有多少积分？"); got == "" {
		t.Fatal("积分相关提问应有回复")
	}
	if got := strategy.Reply(ctx, "今天任务怎么样"); got == "" {
		t.Fatal("任务相关提问应有回复")
	}
	if got := strategy.Reply(ctx, ""); got == "" {
		t.Fatal("空输入应有兜底回复")
	}
}

func TestToMessageBrief(t *testing.T) {
	created := time.Date(2026, 12, 4, 10, 0, 0, 0, time.UTC)
	msg := &entity.ChatMessageDOEntity{
		ID:        7,
		SessionID: 3,
		Role:      entity.MessageRoleAssistant,
		Content:   "你好",
		CreatedAt: created,
	}
	brief := toMessageBrief(msg)
	if brief.ID != 7 || brief.SessionID != 3 || brief.Role != "assistant" || brief.Content != "你好" {
		t.Fatalf("消息视图转换错误: %+v", brief)
	}
}
