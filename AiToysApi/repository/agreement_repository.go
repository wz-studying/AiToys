package repository

import (
	"context"
	"errors"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// AgreementRepository 协议仓库
type AgreementRepository struct {
	db *gorm.DB
}

// NewAgreementRepository 创建协议仓库
func NewAgreementRepository(db *gorm.DB) *AgreementRepository {
	return &AgreementRepository{db: db}
}

// FindLatestByType 获取指定类型最新的一条协议。
//
// "最新" 排序：is_active DESC 优先（同一 type 仅一条为 true），其次 effective_at DESC，
// 再按 version DESC 兜底。空集时返回 (nil, nil)。
func (r *AgreementRepository) FindLatestByType(ctx context.Context, t entity.AgreementType) (*entity.AgreementDOEntity, error) {
	var row entity.AgreementDOEntity
	err := r.db.WithContext(ctx).
		Where("type = ?", string(t)).
		Order("is_active DESC, effective_at DESC, version DESC").
		Limit(1).
		First(&row).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return &row, nil
}

// ListByType 获取指定类型的所有历史协议，按生效时间倒序。
// 包含 is_active=false 的历史版本，便于客户端做版本对比。
// limit <= 0 时使用默认 100 条；limit 上限为 500。
func (r *AgreementRepository) ListByType(ctx context.Context, t entity.AgreementType, limit int) ([]*entity.AgreementDOEntity, error) {
	if limit <= 0 {
		limit = 100
	}
	if limit > 500 {
		limit = 500
	}
	var rows []*entity.AgreementDOEntity
	err := r.db.WithContext(ctx).
		Where("type = ?", string(t)).
		Order("is_active DESC, effective_at DESC, version DESC").
		Limit(limit).
		Find(&rows).Error
	if err != nil {
		return nil, err
	}
	return rows, nil
}