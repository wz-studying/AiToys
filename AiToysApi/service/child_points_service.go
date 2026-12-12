package service

import (
	"context"
	"errors"
	"fmt"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"

	"gorm.io/gorm"
)

// ChildPointsService 儿童积分业务逻辑
type ChildPointsService struct {
	db         *gorm.DB
	pointsRepo *repository.ChildPointsRepository
	transRepo  *repository.PointsTransactionRepository
}

// NewChildPointsService 创建积分Service实例
func NewChildPointsService(db *gorm.DB, pointsRepo *repository.ChildPointsRepository, transRepo *repository.PointsTransactionRepository) *ChildPointsService {
	return &ChildPointsService{
		db:         db,
		pointsRepo: pointsRepo,
		transRepo:  transRepo,
	}
}

// GetPoints 获取儿童积分
func (s *ChildPointsService) GetPoints(ctx context.Context, childID int64) (*entity.ChildPointsDOEntity, error) {
	return s.pointsRepo.GetOrCreate(ctx, childID)
}

// AddPoints 增加积分。
// 余额变更与流水写入在同一事务，任一失败整体回滚。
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

	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		pointsRepo := s.pointsRepo.WithTx(tx)
		transRepo := s.transRepo.WithTx(tx)

		if _, err := pointsRepo.GetOrCreate(ctx, req.ChildID); err != nil {
			return err
		}
		if err := pointsRepo.AddPoints(ctx, req.ChildID, req.Amount, &req.OperatorID); err != nil {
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
		return transRepo.Create(ctx, trans)
	})
}

// UsePoints 使用积分。
// 条件更新防超扣，余额变更与流水在同一事务。
func (s *ChildPointsService) UsePoints(ctx context.Context, req *PointsUseReq) error {
	if req.ChildID <= 0 {
		return errors.New("儿童ID不能为空")
	}
	if req.Amount <= 0 {
		return errors.New("使用积分必须大于0")
	}

	return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		pointsRepo := s.pointsRepo.WithTx(tx)
		transRepo := s.transRepo.WithTx(tx)

		if _, err := pointsRepo.GetByChildID(ctx, req.ChildID); err != nil {
			return repository.ErrPointsAccountNotFound
		}
		if err := pointsRepo.UsePoints(ctx, req.ChildID, req.Amount, &req.OperatorID); err != nil {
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
		return transRepo.Create(ctx, trans)
	})
}

// GetTransactions 获取积分变动记录（简单版本）
func (s *ChildPointsService) GetTransactions(ctx context.Context, childID int64, limit int) ([]*entity.PointsTransactionDOEntity, error) {
	return s.transRepo.GetByChildID(ctx, childID, limit)
}

// GetTransactionsPage 分页查询积分流水
func (s *ChildPointsService) GetTransactionsPage(ctx context.Context, childID int64, page, pageSize int, transType string) ([]*entity.PointsTransactionDOEntity, int64, error) {
	query := &repository.PointsTransactionListQuery{
		ChildID: &childID,
		Offset:  (page - 1) * pageSize,
		Limit:   pageSize,
	}
	if transType != "" {
		query.Type = transType
	}
	return s.transRepo.List(ctx, query)
}

// GetTrend 获取近 N 天积分趋势
func (s *ChildPointsService) GetTrend(ctx context.Context, childID int64, days int) ([]PointsTrendPoint, error) {
	// 获取所有流水记录
	records, err := s.transRepo.GetByChildID(ctx, childID, 0) // limit=0 取全部
	if err != nil {
		return nil, err
	}

	// 按日期聚合收入积分
	now := time.Now()
	trendMap := make(map[string]int)
	for i := days - 1; i >= 0; i-- {
		d := now.AddDate(0, 0, -i)
		key := d.Format("2006-01-02")
		trendMap[key] = 0
	}

	for _, r := range records {
		if r.Amount <= 0 {
			continue
		}
		key := r.CreatedAt.Format("2006-01-02")
		if _, ok := trendMap[key]; ok {
			trendMap[key] += r.Amount
		}
	}

	trend := make([]PointsTrendPoint, 0, days)
	for i := days - 1; i >= 0; i-- {
		d := now.AddDate(0, 0, -i)
		key := d.Format("2006-01-02")
		trend = append(trend, PointsTrendPoint{
			Date:   key,
			Points: trendMap[key],
		})
	}

	return trend, nil
}

// PointsTrendPoint 积分趋势数据点
type PointsTrendPoint struct {
	Date   string `json:"date"`
	Points int    `json:"points"`
}

// Redeem 兑换商品。
// 返回兑换后的剩余可用积分；余额不足或流水写入失败时整体回滚。
func (s *ChildPointsService) Redeem(ctx context.Context, childID int64, cost int, remark string) (int, error) {
	if cost <= 0 {
		return 0, errors.New("兑换积分必须大于0")
	}

	var remaining int
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		pointsRepo := s.pointsRepo.WithTx(tx)
		transRepo := s.transRepo.WithTx(tx)

		points, err := pointsRepo.GetByChildID(ctx, childID)
		if err != nil {
			return repository.ErrPointsAccountNotFound
		}
		if points.AvailablePoints() < cost {
			return repository.ErrInsufficientPoints
		}

		if err := pointsRepo.UsePoints(ctx, childID, cost, nil); err != nil {
			return err
		}

		trans := &entity.PointsTransactionDOEntity{
			ChildID: childID,
			Amount:  -cost,
			Type:    entity.PointsTypeRedeem,
			Remark:  &remark,
		}
		if err := transRepo.Create(ctx, trans); err != nil {
			return fmt.Errorf("写入积分流水失败: %w", err)
		}

		remaining = points.AvailablePoints() - cost
		return nil
	})
	if err != nil {
		return 0, err
	}

	return remaining, nil
}

// PointsAddReq 增加积分请求
type PointsAddReq struct {
	ChildID    int64                        `json:"childId" binding:"required"`
	Amount     int                          `json:"amount" binding:"required"`
	Type       entity.PointsTransactionType `json:"type" binding:"required"`
	RefID      *int64                       `json:"refId"`
	Remark     *string                      `json:"remark"`
	OperatorID int64                        `json:"-"`
}

// PointsUseReq 使用积分请求
type PointsUseReq struct {
	ChildID    int64   `json:"childId" binding:"required"`
	Amount     int     `json:"amount" binding:"required"`
	RefID      *int64  `json:"refId"`
	Remark     *string `json:"remark"`
	OperatorID int64   `json:"-"`
}
