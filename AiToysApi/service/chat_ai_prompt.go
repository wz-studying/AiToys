package service

import (
	"fmt"
	"strings"

	"aitoys/aitoysapi/manage/config"
)

// 历史对话最多带多少轮给策略，由配置提供。
func chatHistoryLimit() int {
	return config.GetConfigManager().LimitsConfig.ChatHistoryLimit
}

// replyStrategy 生成一句 AI 回复。
// 现在由规则实现，接入大模型时替换这个接口的实现即可。
type replyStrategy interface {
	Reply(ctx *AIContext, userInput string) string
}

// ruleReplyStrategy 基于关键词与上下文的规则回复。
type ruleReplyStrategy struct{}

func (ruleReplyStrategy) Reply(ctx *AIContext, userInput string) string {
	text := strings.TrimSpace(userInput)
	if text == "" {
		return "我在这里陪着你呢～"
	}

	switch {
	case strings.Contains(text, "?") || strings.Contains(text, "？"):
		return "好问题，让我想想怎么回答你！"
	case strings.Contains(text, "积分") || strings.Contains(text, "奖励"):
		return fmt.Sprintf("你现在有 %d 积分，继续完成任务还能攒更多哦！", ctx.Points)
	case strings.Contains(text, "任务") || strings.Contains(text, "打卡"):
		if len(ctx.TaskNames) == 0 {
			return "今天还没有安排任务，我们可以先聊聊天～"
		}
		return fmt.Sprintf("今天有 %d 项任务，已经完成 %d 项，加油！", len(ctx.TaskNames), ctx.CompletedCnt)
	case len([]rune(text)) < 4:
		return "想说更多一点吗？我都听着呢。"
	default:
		return fmt.Sprintf("嗯嗯，%s，听起来很有意思呢！", text)
	}
}
