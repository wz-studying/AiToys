package service

import (
	"context"
	"strings"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// ChatAIService 儿童 AI 对话：组装上下文、内容过滤、生成并落库回复。
// 上下文与推理都在服务端完成，前端只负责展示。
type ChatAIService struct {
	messageRepo *repository.ChatMessageRepository
	sessionSvc  *ChatSessionService
	childSvc    *ChildInfoService
	pointsSvc   *ChildPointsService
	taskSvc     *HabitTaskService
	strategy    replyStrategy
}

// NewChatAIService 创建 AI 对话服务。
func NewChatAIService(
	messageRepo *repository.ChatMessageRepository,
	sessionSvc *ChatSessionService,
	childSvc *ChildInfoService,
	pointsSvc *ChildPointsService,
	taskSvc *HabitTaskService,
) *ChatAIService {
	return &ChatAIService{
		messageRepo: messageRepo,
		sessionSvc:  sessionSvc,
		childSvc:    childSvc,
		pointsSvc:   pointsSvc,
		taskSvc:     taskSvc,
		strategy:    ruleReplyStrategy{},
	}
}

func (s *ChatAIService) Reply(ctx context.Context, req *ChatAIReplyReq, operatorID int64) (*ChatAIReplyResp, error) {
	if req.ChildID <= 0 {
		return nil, ValidationErrorf("儿童ID不能为空")
	}
	content := cleanChatInput(req.Content)
	if content == "" {
		return nil, ValidationErrorf("消息内容不能为空")
	}

	session, err := s.sessionSvc.EnsureActiveSession(ctx, req.ChildID, operatorID)
	if err != nil {
		return nil, err
	}

	aiCtx, err := s.buildContext(ctx, session.ChildID, session.ID)
	if err != nil {
		return nil, err
	}

	reply, filtered := safeReply(content)
	if reply == "" {
		reply = s.strategy.Reply(aiCtx, content)
	}

	userMsg, err := s.persist(ctx, session.ID, entity.MessageRoleUser, content, operatorID)
	if err != nil {
		return nil, err
	}
	aiMsg, err := s.persist(ctx, session.ID, entity.MessageRoleAssistant, reply, operatorID)
	if err != nil {
		return nil, err
	}

	return &ChatAIReplyResp{
		SessionID:   session.ID,
		UserMessage: toMessageBrief(userMsg),
		AIMessage:   toMessageBrief(aiMsg),
		Filtered:    filtered != "",
	}, nil
}

// buildContext 从库中取儿童、积分、任务与最近对话，组装上下文。
func (s *ChatAIService) buildContext(ctx context.Context, childID, sessionID int64) (*AIContext, error) {
	child, err := s.childSvc.GetChild(ctx, childID)
	if err != nil {
		return nil, ErrNotFound
	}

	aiCtx := &AIContext{
		ChildID:   child.ID,
		ChildName: child.ChildName,
		AgeYears:  ageInYears(child.BirthDate),
	}

	if points, err := s.pointsSvc.GetPoints(ctx, childID); err == nil && points != nil {
		aiCtx.Points = points.AvailablePoints()
	}

	if tasks, err := s.taskSvc.GetActiveTasks(ctx, childID); err == nil {
		for _, task := range tasks {
			aiCtx.TaskNames = append(aiCtx.TaskNames, task.TaskName)
		}
	}

	history, err := s.messageRepo.GetRecentMessages(ctx, sessionID, chatHistoryLimit())
	if err == nil {
		for _, m := range history {
			aiCtx.History = append(aiCtx.History, HistoryTurn{Role: string(m.Role), Content: m.Content})
		}
	}

	return aiCtx, nil
}

// persist 写入一条消息。
func (s *ChatAIService) persist(ctx context.Context, sessionID int64, role entity.MessageRole, content string, operatorID int64) (*entity.ChatMessageDOEntity, error) {
	msg := &entity.ChatMessageDOEntity{
		SessionID: sessionID,
		Role:      role,
		Content:   content,
	}
	if operatorID > 0 {
		msg.CreatedBy = &operatorID
	}
	if err := s.messageRepo.Create(ctx, msg); err != nil {
		return nil, err
	}
	return msg, nil
}

func toMessageBrief(m *entity.ChatMessageDOEntity) MessageBrief {
	return MessageBrief{
		ID:        m.ID,
		SessionID: m.SessionID,
		Role:      string(m.Role),
		Content:   m.Content,
		CreatedAt: m.CreatedAt.Format(time.RFC3339),
	}
}

// cleanChatInput 去首尾空白并压缩连续空白。
func cleanChatInput(s string) string {
	return strings.TrimSpace(strings.Join(strings.Fields(s), " "))
}

// ageInYears 按出生日期算周岁，缺失时返回 0。
func ageInYears(birth *time.Time) int {
	if birth == nil {
		return 0
	}
	now := time.Now()
	years := now.Year() - birth.Year()
	if now.Month() < birth.Month() || (now.Month() == birth.Month() && now.Day() < birth.Day()) {
		years--
	}
	if years < 0 {
		return 0
	}
	return years
}
