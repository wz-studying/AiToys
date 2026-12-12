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
