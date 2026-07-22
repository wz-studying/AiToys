package service

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// ChildInfoService 儿童信息业务逻辑
type ChildInfoService struct {
	childRepo  *repository.ChildInfoRepository
	pointsRepo *repository.ChildPointsRepository
}

// NewChildInfoService 创建儿童信息Service实例
func NewChildInfoService(childRepo *repository.ChildInfoRepository, pointsRepo *repository.ChildPointsRepository) *ChildInfoService {
	return &ChildInfoService{
		childRepo:  childRepo,
		pointsRepo: pointsRepo,
	}
}

// CreateChild 创建儿童信息
func (s *ChildInfoService) CreateChild(ctx context.Context, req *ChildCreateReq) (*entity.ChildInfoDOEntity, error) {
	if req.UserID <= 0 {
		return nil, errors.New("用户ID不能为空")
	}
	if req.ChildName == "" {
		return nil, errors.New("儿童姓名不能为空")
	}
	if len(req.ChildName) > 30 {
		return nil, errors.New("儿童姓名长度不能超过30个字符")
	}

	count, err := s.childRepo.CountByUserID(ctx, req.UserID)
	if err != nil {
		return nil, err
	}
	if count >= 10 {
		return nil, errors.New("每个家长最多创建10个儿童档案")
	}

	child := &entity.ChildInfoDOEntity{
		UserID:              req.UserID,
		ChildName:           req.ChildName,
		BirthDate:           req.BirthDate,
		Gender:              req.Gender,
		Avatar:              req.Avatar,
		Personality:         req.Personality,
		Status:              entity.ChildStatusNormal,
		PreferredVoice:      entity.PreferredVoiceGentle, // 默认温柔姐姐
		WakeWord:            "小伴小伴",                      // 默认唤醒词
		EmotionAlertEnabled: true,                        // 默认开启情绪预警
	}
	child.CreatedBy = &req.OperatorID

	if err := s.childRepo.Create(ctx, child); err != nil {
		return nil, err
	}

	return child, nil
}

// GetChild 获取儿童信息
func (s *ChildInfoService) GetChild(ctx context.Context, id int64) (*entity.ChildInfoDOEntity, error) {
	return s.childRepo.GetByID(ctx, id)
}

// GetUserChildren 获取家长的所有儿童
func (s *ChildInfoService) GetUserChildren(ctx context.Context, userID int64) ([]*entity.ChildInfoDOEntity, error) {
	return s.childRepo.GetByUserID(ctx, userID)
}

// UpdateChild 更新儿童信息
func (s *ChildInfoService) UpdateChild(ctx context.Context, req *ChildUpdateReq) error {
	child, err := s.childRepo.GetByID(ctx, req.ID)
	if err != nil {
		return errors.New("儿童档案不存在")
	}

	if req.ChildName != nil {
		if *req.ChildName == "" {
			return errors.New("儿童姓名不能为空")
		}
		child.ChildName = *req.ChildName
	}
	if req.BirthDate != nil {
		child.BirthDate = req.BirthDate
	}
	if req.Gender != nil {
		child.Gender = req.Gender
	}
	if req.Avatar != nil {
		child.Avatar = req.Avatar
	}
	if req.Personality != nil {
		child.Personality = req.Personality
	}
	if req.Status != nil {
		child.Status = *req.Status
	}

	child.UpdatedBy = &req.OperatorID
	return s.childRepo.Update(ctx, child)
}

// DeleteChild 删除儿童档案
func (s *ChildInfoService) DeleteChild(ctx context.Context, id, operatorID int64) error {
	child, err := s.childRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("儿童档案不存在")
	}
	_ = child
	return s.childRepo.Delete(ctx, id, &operatorID)
}

// ListChildren 儿童列表
func (s *ChildInfoService) ListChildren(ctx context.Context, req *ChildListReq) (*ChildListResp, error) {
	query := &repository.ChildInfoListQuery{
		UserID:    req.UserID,
		ChildName: req.ChildName,
		Status:    req.Status,
		Offset:    req.Offset,
		Limit:     req.Limit,
		OrderBy:   req.OrderBy,
		OrderDesc: req.OrderDesc,
	}

	children, total, err := s.childRepo.List(ctx, query)
	if err != nil {
		return nil, err
	}

	return &ChildListResp{
		List:  children,
		Total: total,
	}, nil
}

// ChildCreateReq 创建儿童请求
type ChildCreateReq struct {
	UserID      int64
	ChildName   string
	BirthDate   *time.Time
	Gender      *entity.ChildGender
	Avatar      *string
	Personality *string
	OperatorID  int64
}

// ChildUpdateReq 更新儿童请求
type ChildUpdateReq struct {
	ID          int64
	ChildName   *string
	BirthDate   *time.Time
	Gender      *entity.ChildGender
	Avatar      *string
	Personality *string
	Status      *entity.ChildStatus
	OperatorID  int64
}

// ChildListReq 儿童列表请求
type ChildListReq struct {
	UserID    *int64
	ChildName string
	Status    *entity.ChildStatus
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}

// ChildListResp 儿童列表响应
type ChildListResp struct {
	List  []*entity.ChildInfoDOEntity
	Total int64
}
