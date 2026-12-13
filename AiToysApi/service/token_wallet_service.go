package service

import (
	"context"
	"fmt"
	"math/rand"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"

	"gorm.io/gorm"
)

// RechargePackage 充值套餐（服务端定价，前端只按 id 选）
type RechargePackage struct {
	ID         string `json:"id"`
	Tokens     int    `json:"tokens"`
	Bonus      int    `json:"bonus"`
	PriceCents int    `json:"priceCents"`
	Tag        string `json:"tag,omitempty"`
}

// 套餐价格以服务端为准，前端不参与金额计算
var rechargePackages = []RechargePackage{
	{ID: "pkg_min", Tokens: 100, PriceCents: 600, Tag: "体验装"},
	{ID: "pkg_basic", Tokens: 500, Bonus: 50, PriceCents: 2900, Tag: "加赠 10%"},
	{ID: "pkg_pro", Tokens: 1000, Bonus: 150, PriceCents: 5800, Tag: "推荐"},
	{ID: "pkg_max", Tokens: 3000, Bonus: 600, PriceCents: 16800, Tag: "加赠 20%"},
}

// TokenWalletService Token 钱包与充值业务
type TokenWalletService struct {
	db         *gorm.DB
	walletRepo *repository.TokenWalletRepository
}

// NewTokenWalletService 创建 Token 钱包 Service
func NewTokenWalletService(db *gorm.DB, walletRepo *repository.TokenWalletRepository) *TokenWalletService {
	return &TokenWalletService{db: db, walletRepo: walletRepo}
}

// ListPackages 返回充值套餐
func (s *TokenWalletService) ListPackages() []RechargePackage {
	return rechargePackages
}

// GetBalance 获取钱包余额，不存在则创建
func (s *TokenWalletService) GetBalance(ctx context.Context, userID int64) (*entity.TokenWalletDOEntity, error) {
	return s.walletRepo.GetOrCreateWallet(ctx, userID)
}

// CreateOrder 按套餐下单，金额与 Token 数由服务端决定
func (s *TokenWalletService) CreateOrder(ctx context.Context, userID int64, packageID string) (*entity.RechargeOrderDOEntity, error) {
	var pkg *RechargePackage
	for i := range rechargePackages {
		if rechargePackages[i].ID == packageID {
			pkg = &rechargePackages[i]
			break
		}
	}
	if pkg == nil {
		return nil, ValidationErrorf("充值套餐不存在: %s", packageID)
	}

	order := &entity.RechargeOrderDOEntity{
		OrderNo:     newRechargeOrderNo(),
		UserID:      userID,
		PackageID:   pkg.ID,
		Tokens:      pkg.Tokens + pkg.Bonus,
		AmountCents: pkg.PriceCents,
		Status:      entity.RechargeStatusPending,
	}
	if err := s.walletRepo.CreateOrder(ctx, order); err != nil {
		return nil, err
	}
	return order, nil
}

// ConfirmOrder 支付确认。
// 订单状态迁移与钱包加币在同一事务，重复确认不会重复加币。
func (s *TokenWalletService) ConfirmOrder(ctx context.Context, userID int64, orderNo string) (*entity.RechargeOrderDOEntity, error) {
	var result *entity.RechargeOrderDOEntity
	err := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		repo := s.walletRepo.WithTx(tx)
		order, err := repo.GetOrderByNo(ctx, orderNo)
		if err != nil {
			if err == gorm.ErrRecordNotFound {
				return repository.ErrRechargeOrderNotFound
			}
			return err
		}
		if order.UserID != userID {
			return ErrForbidden
		}
		// 已支付直接返回，保证幂等
		if order.Status == entity.RechargeStatusPaid {
			result = order
			return nil
		}

		paidAt := time.Now()
		ok, err := repo.MarkOrderPaid(ctx, orderNo, paidAt)
		if err != nil {
			return err
		}
		if !ok {
			return ValidationErrorf("订单状态不可支付: %s", order.Status)
		}
		if _, err := repo.GetOrCreateWallet(ctx, userID); err != nil {
			return err
		}
		if err := repo.AddBalance(ctx, userID, order.Tokens); err != nil {
			return err
		}

		order.Status = entity.RechargeStatusPaid
		order.PaidAt = &paidAt
		result = order
		return nil
	})
	if err != nil {
		return nil, err
	}
	return result, nil
}

// ListOrders 查询用户最近充值订单
func (s *TokenWalletService) ListOrders(ctx context.Context, userID int64, limit int) ([]*entity.RechargeOrderDOEntity, error) {
	return s.walletRepo.ListOrdersByUser(ctx, userID, limit)
}

// Spend 扣减 Token（AI 对话 / 报告生成等消耗场景）
func (s *TokenWalletService) Spend(ctx context.Context, userID int64, tokens int) (*entity.TokenWalletDOEntity, error) {
	if tokens <= 0 {
		return nil, ValidationErrorf("扣减数量必须为正")
	}
	wallet, err := s.walletRepo.GetOrCreateWallet(ctx, userID)
	if err != nil {
		return nil, err
	}
	if wallet.Balance < tokens {
		return nil, ErrInsufficientPoints
	}
	if err := s.walletRepo.SpendBalance(ctx, userID, tokens); err != nil {
		if err == repository.ErrInsufficientTokens {
			return nil, ErrInsufficientPoints
		}
		return nil, err
	}
	return s.walletRepo.GetWalletByUser(ctx, userID)
}

// newRechargeOrderNo 订单号：RCG-年月日-随机串
func newRechargeOrderNo() string {
	const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	buf := make([]byte, 6)
	for i := range buf {
		buf[i] = charset[rand.Intn(len(charset))]
	}
	return fmt.Sprintf("RCG-%s-%s", time.Now().Format("20060102"), string(buf))
}
