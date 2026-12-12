package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// PointsTransactionRepository 积分变动记录表数据库操作
type PointsTransactionRepository struct {
	db *gorm.DB
}

// NewPointsTransactionRepository 创建积分变动Repository实例
func NewPointsTransactionRepository(db *gorm.DB) *PointsTransactionRepository {
	return &PointsTransactionRepository{db: db}
}

// WithTx 返回绑定到指定事务的副本。
func (r *PointsTransactionRepository) WithTx(tx *gorm.DB) *PointsTransactionRepository {
	return &PointsTransactionRepository{db: tx}
}

// Create 创建积分变动记录
func (r *PointsTransactionRepository) Create(ctx context.Context, trans *entity.PointsTransactionDOEntity) error {
	now := time.Now()
	trans.CreatedAt = now
	trans.UpdatedAt = now
	return r.db.WithContext(ctx).Create(trans).Error
}

// GetByID 根据ID查询
func (r *PointsTransactionRepository) GetByID(ctx context.Context, id int64) (*entity.PointsTransactionDOEntity, error) {
	var trans entity.PointsTransactionDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&trans).Error
	if err != nil {
		return nil, err
	}
	return &trans, nil
}

// GetByChildID 根据儿童ID查询
func (r *PointsTransactionRepository) GetByChildID(ctx context.Context, childID int64, limit int) ([]*entity.PointsTransactionDOEntity, error) {
	var trans []*entity.PointsTransactionDOEntity
	query := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Order("created_at DESC")

	if limit > 0 {
		query = query.Limit(limit)
	}

	err := query.Find(&trans).Error
	if err != nil {
		return nil, err
	}
	return trans, nil
}

// Update 更新
func (r *PointsTransactionRepository) Update(ctx context.Context, trans *entity.PointsTransactionDOEntity) error {
	trans.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", trans.ID).
		Updates(trans).Error
}

// Delete 软删除
func (r *PointsTransactionRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.PointsTransactionDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// List 查询列表
func (r *PointsTransactionRepository) List(ctx context.Context, query *PointsTransactionListQuery) ([]*entity.PointsTransactionDOEntity, int64, error) {
	var trans []*entity.PointsTransactionDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.PointsTransactionDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.ChildID != nil {
			db = db.Where("child_id = ?", *query.ChildID)
		}
		if query.Type != "" {
			db = db.Where("type = ?", query.Type)
		}
		if query.RefID != nil {
			db = db.Where("ref_id = ?", *query.RefID)
		}
	}

	err := db.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	if query != nil && query.Offset > 0 {
		db = db.Offset(query.Offset)
	}
	if query != nil && query.Limit > 0 {
		db = db.Limit(query.Limit)
	} else {
		db = db.Limit(20)
	}

	db = db.Order("created_at DESC")

	err = db.Find(&trans).Error
	if err != nil {
		return nil, 0, err
	}

	return trans, total, nil
}

// PointsTransactionListQuery 积分变动列表查询条件
type PointsTransactionListQuery struct {
	ChildID   *int64
	Type      string
	RefID     *int64
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}
