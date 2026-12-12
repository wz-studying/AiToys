package entity

import "time"

// ChildPointsDOEntity 儿童积分总账表
type ChildPointsDOEntity struct {
	ID          int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID     int64      `json:"childId" gorm:"column:child_id;not null;uniqueIndex:uk_child_points_child_id"`
	TotalPoints int        `json:"totalPoints" gorm:"column:total_points;default:0"`
	UsedPoints  int        `json:"usedPoints" gorm:"column:used_points;default:0"`
	ExtData     JSONB      `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt   time.Time  `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy   *int64     `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt   time.Time  `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy   *int64     `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt   *time.Time `json:"deletedAt" gorm:"column:deleted_at"`
}

func (ChildPointsDOEntity) TableName() string {
	return "child_points"
}

// AvailablePoints 获取可用积分
func (p *ChildPointsDOEntity) AvailablePoints() int {
	return p.TotalPoints - p.UsedPoints
}
