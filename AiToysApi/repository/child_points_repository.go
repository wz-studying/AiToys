package repository

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// 积分账户错误。service 层直接透传给 handler。
var (
	// ErrInsufficientPoints 可用积分不足。
	ErrInsufficientPoints = errors.New("可用积分不足")
	// ErrPointsAccountNotFound 积分账户不存在。
	ErrPointsAccountNotFound = errors.New("积分账户不存在")
)

// ChildPointsRepository 儿童积分表数据库操作
type ChildPointsRepository struct {
	db *gorm.DB
}

// NewChildPointsRepository 创建儿童积分Repository实例
func NewChildPointsRepository(db *gorm.DB) *ChildPointsRepository {
	return &ChildPointsRepository{db: db}
}

// WithTx 返回绑定到指定事务的副本。
func (r *ChildPointsRepository) WithTx(tx *gorm.DB) *ChildPointsRepository {
	return &ChildPointsRepository{db: tx}
}

// Create 创建积分记录
func (r *ChildPointsRepository) Create(ctx context.Context, points *entity.ChildPointsDOEntity) error {
	now := time.Now()
	points.CreatedAt = now
	points.UpdatedAt = now
	return r.db.WithContext(ctx).Create(points).Error
}

// GetByID 根据ID查询积分记录
func (r *ChildPointsRepository) GetByID(ctx context.Context, id int64) (*entity.ChildPointsDOEntity, error) {
	var points entity.ChildPointsDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&points).Error
	if err != nil {
		return nil, err
	}
	return &points, nil
}

// GetByChildID 根据儿童ID查询积分记录
func (r *ChildPointsRepository) GetByChildID(ctx context.Context, childID int64) (*entity.ChildPointsDOEntity, error) {
	var points entity.ChildPointsDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		First(&points).Error
	if err != nil {
		return nil, err
	}
	return &points, nil
}

// GetOrCreate 获取或创建积分记录
func (r *ChildPointsRepository) GetOrCreate(ctx context.Context, childID int64) (*entity.ChildPointsDOEntity, error) {
	points, err := r.GetByChildID(ctx, childID)
	if err == nil {
		return points, nil
	}
	if err != gorm.ErrRecordNotFound {
		return nil, err
	}

	newPoints := &entity.ChildPointsDOEntity{
		ChildID:     childID,
		TotalPoints: 0,
		UsedPoints:  0,
	}
	err = r.Create(ctx, newPoints)
	if err != nil {
		return nil, err
	}
	return newPoints, nil
}

// Update 更新积分记录
func (r *ChildPointsRepository) Update(ctx context.Context, points *entity.ChildPointsDOEntity) error {
	points.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", points.ID).
		Updates(points).Error
}

// AddPoints 增加积分
func (r *ChildPointsRepository) AddPoints(ctx context.Context, childID int64, amount int, operatorID *int64) error {
	updates := map[string]interface{}{
		"total_points": gorm.Expr("total_points + ?", amount),
		"updated_at":   time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChildPointsDOEntity{}).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Updates(updates).Error
}

// UsePoints 使用积分。
// 条件更新保证并发下不超扣：余额不足时 RowsAffected 为 0，返回 ErrInsufficientPoints。
func (r *ChildPointsRepository) UsePoints(ctx context.Context, childID int64, amount int, operatorID *int64) error {
	updates := map[string]interface{}{
		"used_points": gorm.Expr("used_points + ?", amount),
		"updated_at":  time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	res := r.db.WithContext(ctx).
		Model(&entity.ChildPointsDOEntity{}).
		Where("child_id = ? AND deleted_at IS NULL AND used_points + ? <= total_points", childID, amount).
		Updates(updates)
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrInsufficientPoints
	}
	return nil
}

// Delete 软删除积分记录
func (r *ChildPointsRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.ChildPointsDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// ChildPointsListQuery 积分记录列表查询条件
type ChildPointsListQuery struct {
	ChildID   *int64
	MinPoints *int
	MaxPoints *int
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}
