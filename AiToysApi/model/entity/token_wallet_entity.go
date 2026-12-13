package entity

import "time"

// TokenWalletDOEntity 用户 Token 钱包总账
// 一个用户一条记录，余额为当前可用 Token。
type TokenWalletDOEntity struct {
	ID             int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	UserID         int64      `json:"userId" gorm:"column:user_id;not null;uniqueIndex:uk_token_wallet_user_id"`
	Balance        int        `json:"balance" gorm:"column:balance;default:0"`
	TotalRecharged int        `json:"totalRecharged" gorm:"column:total_recharged;default:0"`
	TotalSpent     int        `json:"totalSpent" gorm:"column:total_spent;default:0"`
	CreatedAt      time.Time  `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt      time.Time  `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	DeletedAt      *time.Time `json:"deletedAt" gorm:"column:deleted_at"`
}

func (TokenWalletDOEntity) TableName() string {
	return "token_wallet"
}

// RechargeOrderStatus 充值订单状态
type RechargeOrderStatus string

const (
	RechargeStatusPending   RechargeOrderStatus = "pending"
	RechargeStatusPaid      RechargeOrderStatus = "paid"
	RechargeStatusFailed    RechargeOrderStatus = "failed"
	RechargeStatusCancelled RechargeOrderStatus = "cancelled"
)

// RechargeOrderDOEntity Token 充值订单
type RechargeOrderDOEntity struct {
	ID          int64               `json:"id" gorm:"primaryKey;autoIncrement"`
	OrderNo     string              `json:"orderNo" gorm:"column:order_no;size:40;not null;uniqueIndex:uk_recharge_order_no"`
	UserID      int64               `json:"userId" gorm:"column:user_id;not null;index:idx_recharge_order_user"`
	PackageID   string              `json:"packageId" gorm:"column:package_id;size:40;not null"`
	Tokens      int                 `json:"tokens" gorm:"column:tokens;not null"`
	AmountCents int                 `json:"amountCents" gorm:"column:amount_cents;not null"`
	Status      RechargeOrderStatus `json:"status" gorm:"column:status;size:20;not null;default:'pending'"`
	PaidAt      *time.Time          `json:"paidAt" gorm:"column:paid_at"`
	CreatedAt   time.Time           `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt   time.Time           `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	DeletedAt   *time.Time          `json:"deletedAt" gorm:"column:deleted_at"`
}

func (RechargeOrderDOEntity) TableName() string {
	return "recharge_order"
}
