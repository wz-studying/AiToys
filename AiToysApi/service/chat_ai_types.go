package service

// ChatAIReplyReq AI 回复请求。
// 上下文全部由服务端按 childId 从库里取，前端只传会话与用户消息。
type ChatAIReplyReq struct {
	ChildID int64  `json:"childId" binding:"required"`
	Content string `json:"content" binding:"required"`
}

// ChatAIReplyResp AI 回复结果。
type ChatAIReplyResp struct {
	// SessionID 本轮对话写入的会话，前端保存后续聊。
	SessionID int64 `json:"sessionId"`
	// UserMessage 持久化后的用户消息。
	UserMessage MessageBrief `json:"userMessage"`
	// AIMessage 持久化后的 AI 消息。
	AIMessage MessageBrief `json:"aiMessage"`
	// Filtered 内容命中敏感词时为 true，此时 AI 消息为安抚话术。
	Filtered bool `json:"filtered"`
}

// MessageBrief 消息精简视图，避免把实体内字段全部下发。
type MessageBrief struct {
	ID        int64  `json:"id"`
	SessionID int64  `json:"sessionId"`
	Role      string `json:"role"`
	Content   string `json:"content"`
	CreatedAt string `json:"createdAt"`
}

// AIContext 交给回复策略的儿童上下文。
type AIContext struct {
	ChildID      int64
	ChildName    string
	AgeYears     int
	Points       int
	TaskNames    []string
	CompletedCnt int
	History      []HistoryTurn
}

// HistoryTurn 历史对话轮次。
type HistoryTurn struct {
	Role    string
	Content string
}
