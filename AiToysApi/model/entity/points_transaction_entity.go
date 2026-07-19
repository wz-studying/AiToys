package entity

import "time"

// PointsTransactionType 积分变动类型枚举
type PointsTransactionType string

const (
	PointsTypeTaskReward   PointsTransactionType = "TASK_REWARD"   // 任务奖励
	PointsTypeRedeem      PointsTransactionType = "REDEEM"        // 兑换
	PointsTypeAdminAdjust PointsTransactionType = "ADMIN_ADJUST"   // 管理员调整
)

func (t PointsTransactionType) GetByCode(code string) PointsTransactionType {
	return PointsTransactionType(code)
}

func (t PointsTransactionType) Desc() string {
	switch t {
	case PointsTypeTaskReward:
		return "任务奖励"
	case PointsTypeRedeem:
		return "兑换"
	case PointsTypeAdminAdjust:
		return "管理员调整"
	default:
		return "未知"
	}
}

// PointsTransactionDOEntity 积分变动明细表
type PointsTransactionDOEntity struct {
	ID        int64                   `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID   int64                   `json:"childId" gorm:"column:child_id;not null"`
	Amount    int                      `json:"amount" gorm:"column:amount;not null"`
	Type      PointsTransactionType    `json:"type" gorm:"column:type;size:20;not null"`
	RefID     *int64                  `json:"refId" gorm:"column:ref_id"`
	Remark    *string                 `json:"remark" gorm:"column:remark;type:text"`
	ExtData   JSONB                   `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt time.Time               `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy *int64                  `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt time.Time               `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy *int64                  `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt *time.Time              `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (PointsTransactionDOEntity) TableName() string {
	return "points_transaction"
}
