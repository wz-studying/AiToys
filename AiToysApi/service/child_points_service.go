package service

import (
	"context"
	"errors"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// ChildPointsService 儿童积分业务逻辑
type ChildPointsService struct {
	pointsRepo *repository.ChildPointsRepository
	transRepo  *repository.PointsTransactionRepository
}

// NewChildPointsService 创建积分Service实例
func NewChildPointsService(pointsRepo *repository.ChildPointsRepository, transRepo *repository.PointsTransactionRepository) *ChildPointsService {
	return &ChildPointsService{
		pointsRepo: pointsRepo,
		transRepo:  transRepo,
	}
}

// GetPoints 获取儿童积分
func (s *ChildPointsService) GetPoints(ctx context.Context, childID int64) (*entity.ChildPointsDOEntity, error) {
	return s.pointsRepo.GetOrCreate(ctx, childID)
}

// AddPoints 增加积分
func (s *ChildPointsService) AddPoints(ctx context.Context, req *PointsAddReq) error {
	if req.ChildID <= 0 {
		return errors.New("儿童ID不能为空")
	}
	if req.Amount <= 0 {
		return errors.New("增加积分必须大于0")
	}
	if req.Type == "" {
		return errors.New("变动类型不能为空")
	}

	if _, err := s.pointsRepo.GetOrCreate(ctx, req.ChildID); err != nil {
		return err
	}

	if err := s.pointsRepo.AddPoints(ctx, req.ChildID, req.Amount, &req.OperatorID); err != nil {
		return err
	}

	trans := &entity.PointsTransactionDOEntity{
		ChildID: req.ChildID,
		Amount:  req.Amount,
		Type:    req.Type,
		RefID:   req.RefID,
		Remark:  req.Remark,
	}
	trans.CreatedBy = &req.OperatorID

	return s.transRepo.Create(ctx, trans)
}

// UsePoints 使用积分
func (s *ChildPointsService) UsePoints(ctx context.Context, req *PointsUseReq) error {
	if req.ChildID <= 0 {
		return errors.New("儿童ID不能为空")
	}
	if req.Amount <= 0 {
		return errors.New("使用积分必须大于0")
	}

	points, err := s.pointsRepo.GetByChildID(ctx, req.ChildID)
	if err != nil {
		return errors.New("积分账户不存在")
	}

	available := points.TotalPoints - points.UsedPoints
	if available < req.Amount {
		return errors.New("可用积分不足")
	}

	if err := s.pointsRepo.UsePoints(ctx, req.ChildID, req.Amount, &req.OperatorID); err != nil {
		return err
	}

	trans := &entity.PointsTransactionDOEntity{
		ChildID: req.ChildID,
		Amount:  -req.Amount,
		Type:    entity.PointsTypeRedeem,
		RefID:   req.RefID,
		Remark:  req.Remark,
	}
	trans.CreatedBy = &req.OperatorID

	return s.transRepo.Create(ctx, trans)
}

// GetTransactions 获取积分变动记录
func (s *ChildPointsService) GetTransactions(ctx context.Context, childID int64, limit int) ([]*entity.PointsTransactionDOEntity, error) {
	return s.transRepo.GetByChildID(ctx, childID, limit)
}

// PointsAddReq 增加积分请求
type PointsAddReq struct {
	ChildID    int64
	Amount     int
	Type       entity.PointsTransactionType
	RefID      *int64
	Remark     *string
	OperatorID int64
}

// PointsUseReq 使用积分请求
type PointsUseReq struct {
	ChildID    int64
	Amount     int
	RefID      *int64
	Remark     *string
	OperatorID int64
}