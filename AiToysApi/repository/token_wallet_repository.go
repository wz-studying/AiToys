package repository

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// Token 钱包相关错误，service 层直接透传给 handler。
var (
	// ErrInsufficientTokens 可用 Token 不足。
	ErrInsufficientTokens = errors.New("Token 余额不足")
	// ErrRechargeOrderNotFound 充值订单不存在。
	ErrRechargeOrderNotFound = errors.New("充值订单不存在")
)

// TokenWalletRepository Token 钱包与充值订单的数据库操作
type TokenWalletRepository struct {
	db *gorm.DB
}

// NewTokenWalletRepository 创建 Token 钱包仓储
func NewTokenWalletRepository(db *gorm.DB) *TokenWalletRepository {
	return &TokenWalletRepository{db: db}
}

// WithTx 返回绑定到指定事务的副本
func (r *TokenWalletRepository) WithTx(tx *gorm.DB) *TokenWalletRepository {
	return &TokenWalletRepository{db: tx}
}

// GetWalletByUser 查询钱包，不存在返回 gorm.ErrRecordNotFound
func (r *TokenWalletRepository) GetWalletByUser(ctx context.Context, userID int64) (*entity.TokenWalletDOEntity, error) {
	var wallet entity.TokenWalletDOEntity
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		First(&wallet).Error
	if err != nil {
		return nil, err
	}
	return &wallet, nil
}

// GetOrCreateWallet 获取或创建钱包
func (r *TokenWalletRepository) GetOrCreateWallet(ctx context.Context, userID int64) (*entity.TokenWalletDOEntity, error) {
	wallet, err := r.GetWalletByUser(ctx, userID)
	if err == nil {
		return wallet, nil
	}
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, err
	}
	wallet = &entity.TokenWalletDOEntity{UserID: userID}
	if err := r.db.WithContext(ctx).Create(wallet).Error; err != nil {
		// 并发下唯一索引冲突，回读一次
		if existing, readErr := r.GetWalletByUser(ctx, userID); readErr == nil {
			return existing, nil
		}
		return nil, err
	}
	return wallet, nil
}

// AddBalance 增加余额与累计充值
func (r *TokenWalletRepository) AddBalance(ctx context.Context, userID int64, tokens int) error {
	return r.db.WithContext(ctx).
		Model(&entity.TokenWalletDOEntity{}).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		Updates(map[string]interface{}{
			"balance":         gorm.Expr("balance + ?", tokens),
			"total_recharged": gorm.Expr("total_recharged + ?", tokens),
			"updated_at":      time.Now(),
		}).Error
}

// SpendBalance 扣减余额。
// 条件更新保证并发下不超扣：余额不足时 RowsAffected 为 0。
func (r *TokenWalletRepository) SpendBalance(ctx context.Context, userID int64, tokens int) error {
	res := r.db.WithContext(ctx).
		Model(&entity.TokenWalletDOEntity{}).
		Where("user_id = ? AND deleted_at IS NULL AND balance >= ?", userID, tokens).
		Updates(map[string]interface{}{
			"balance":     gorm.Expr("balance - ?", tokens),
			"total_spent": gorm.Expr("total_spent + ?", tokens),
			"updated_at":  time.Now(),
		})
	if res.Error != nil {
		return res.Error
	}
	if res.RowsAffected == 0 {
		return ErrInsufficientTokens
	}
	return nil
}

// CreateOrder 创建充值订单
func (r *TokenWalletRepository) CreateOrder(ctx context.Context, order *entity.RechargeOrderDOEntity) error {
	return r.db.WithContext(ctx).Create(order).Error
}

// GetOrderByNo 按订单号查询订单
func (r *TokenWalletRepository) GetOrderByNo(ctx context.Context, orderNo string) (*entity.RechargeOrderDOEntity, error) {
	var order entity.RechargeOrderDOEntity
	err := r.db.WithContext(ctx).
		Where("order_no = ? AND deleted_at IS NULL", orderNo).
		First(&order).Error
	if err != nil {
		return nil, err
	}
	return &order, nil
}

// MarkOrderPaid 条件更新订单状态 pending → paid，返回是否更新成功
func (r *TokenWalletRepository) MarkOrderPaid(ctx context.Context, orderNo string, paidAt time.Time) (bool, error) {
	res := r.db.WithContext(ctx).
		Model(&entity.RechargeOrderDOEntity{}).
		Where("order_no = ? AND status = ? AND deleted_at IS NULL", orderNo, entity.RechargeStatusPending).
		Updates(map[string]interface{}{
			"status":     entity.RechargeStatusPaid,
			"paid_at":    paidAt,
			"updated_at": paidAt,
		})
	if res.Error != nil {
		return false, res.Error
	}
	return res.RowsAffected > 0, nil
}

// ListOrdersByUser 查询用户最近的充值订单
func (r *TokenWalletRepository) ListOrdersByUser(ctx context.Context, userID int64, limit int) ([]*entity.RechargeOrderDOEntity, error) {
	var orders []*entity.RechargeOrderDOEntity
	err := r.db.WithContext(ctx).
		Where("user_id = ? AND deleted_at IS NULL", userID).
		Order("created_at DESC").
		Limit(limit).
		Find(&orders).Error
	return orders, err
}
