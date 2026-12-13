package service

import (
	"context"
	"errors"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// ChatSessionService 对话会话业务逻辑
type ChatSessionService struct {
	sessionRepo *repository.ChatSessionRepository
	deviceRepo  *repository.DeviceRepository
}

// NewChatSessionService 创建会话Service实例
func NewChatSessionService(sessionRepo *repository.ChatSessionRepository, deviceRepo *repository.DeviceRepository) *ChatSessionService {
	return &ChatSessionService{sessionRepo: sessionRepo, deviceRepo: deviceRepo}
}

// EnsureActiveSession 取儿童最近一个未结束会话，没有则用该儿童最新设备建一个。
// 会话必须挂在设备上（device_id 非空且有外键），没有设备时直接报错让用户先绑定。
func (s *ChatSessionService) EnsureActiveSession(ctx context.Context, childID, operatorID int64) (*entity.ChatSessionDOEntity, error) {
	if childID <= 0 {
		return nil, ValidationErrorf("儿童ID不能为空")
	}

	recent, err := s.sessionRepo.GetByChildID(ctx, childID, 1)
	if err == nil && len(recent) > 0 && recent[0].EndedAt == nil {
		return recent[0], nil
	}

	devices, err := s.deviceRepo.GetByChildID(ctx, childID)
	if err != nil {
		return nil, err
	}
	if len(devices) == 0 {
		return nil, ValidationErrorf("该儿童尚未绑定设备，无法开启对话")
	}

	session := &entity.ChatSessionDOEntity{
		ChildID:  childID,
		DeviceID: devices[0].ID,
	}
	if operatorID > 0 {
		session.CreatedBy = &operatorID
	}
	if err := s.sessionRepo.Create(ctx, session); err != nil {
		return nil, err
	}
	return session, nil
}

// CreateSession 创建会话
func (s *ChatSessionService) CreateSession(ctx context.Context, req *SessionCreateReq) (*entity.ChatSessionDOEntity, error) {
	if req.DeviceID <= 0 {
		return nil, errors.New("设备ID不能为空")
	}
	if req.ChildID <= 0 {
		return nil, errors.New("儿童ID不能为空")
	}

	session := &entity.ChatSessionDOEntity{
		DeviceID:      req.DeviceID,
		ChildID:       req.ChildID,
		Title:         req.Title,
		ModelName:     req.ModelName,
		PromptVersion: req.PromptVersion,
	}
	session.CreatedBy = &req.OperatorID

	if err := s.sessionRepo.Create(ctx, session); err != nil {
		return nil, err
	}

	return session, nil
}

// GetSession 获取会话
func (s *ChatSessionService) GetSession(ctx context.Context, id int64) (*entity.ChatSessionDOEntity, error) {
	return s.sessionRepo.GetByID(ctx, id)
}

// GetChildSessions 获取儿童的会话列表
func (s *ChatSessionService) GetChildSessions(ctx context.Context, childID int64, limit int) ([]*entity.ChatSessionDOEntity, error) {
	return s.sessionRepo.GetByChildID(ctx, childID, limit)
}

// UpdateSession 更新会话
func (s *ChatSessionService) UpdateSession(ctx context.Context, req *SessionUpdateReq) error {
	session, err := s.sessionRepo.GetByID(ctx, req.ID)
	if err != nil {
		return errors.New("会话不存在")
	}

	if req.Title != nil {
		session.Title = req.Title
	}
	if req.ModelName != nil {
		session.ModelName = req.ModelName
	}
	if req.PromptVersion != nil {
		session.PromptVersion = req.PromptVersion
	}

	session.UpdatedBy = &req.OperatorID
	return s.sessionRepo.Update(ctx, session)
}

// EndSession 结束会话
func (s *ChatSessionService) EndSession(ctx context.Context, id int64) error {
	_, err := s.sessionRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("会话不存在")
	}
	return s.sessionRepo.EndSession(ctx, id)
}

// DeleteSession 删除会话
func (s *ChatSessionService) DeleteSession(ctx context.Context, id, operatorID int64) error {
	_, err := s.sessionRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("会话不存在")
	}
	return s.sessionRepo.Delete(ctx, id, &operatorID)
}

// ListSessions 会话列表
func (s *ChatSessionService) ListSessions(ctx context.Context, req *SessionListReq) (*SessionListResp, error) {
	query := &repository.ChatSessionListQuery{
		DeviceID:  req.DeviceID,
		ChildID:   req.ChildID,
		Title:     req.Title,
		Offset:    req.Offset,
		Limit:     req.Limit,
		OrderBy:   req.OrderBy,
		OrderDesc: req.OrderDesc,
	}

	sessions, total, err := s.sessionRepo.List(ctx, query)
	if err != nil {
		return nil, err
	}

	return &SessionListResp{
		List:  sessions,
		Total: total,
	}, nil
}

// SessionCreateReq 创建会话请求
type SessionCreateReq struct {
	DeviceID      int64   `json:"deviceId" binding:"required"`
	ChildID       int64   `json:"childId" binding:"required"`
	Title         *string `json:"title,omitempty"`
	ModelName     *string `json:"modelName,omitempty"`
	PromptVersion *string `json:"promptVersion,omitempty"`
	OperatorID    int64
}

// SessionUpdateReq 更新会话请求
type SessionUpdateReq struct {
	ID            int64
	Title         *string `json:"title,omitempty"`
	ModelName     *string `json:"modelName,omitempty"`
	PromptVersion *string `json:"promptVersion,omitempty"`
	OperatorID    int64
}

// SessionListReq 会话列表请求
type SessionListReq struct {
	DeviceID  *int64
	ChildID   *int64
	Title     string
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}

// SessionListResp 会话列表响应
type SessionListResp struct {
	List  []*entity.ChatSessionDOEntity
	Total int64
}
