package entity

import "time"

// PostureBehaviorType 不良行为类型枚举
type PostureBehaviorType int

const (
	PostureHunch     PostureBehaviorType = 1 // 弯腰驼背
	PostureLowHead   PostureBehaviorType = 2 // 低头趴桌
	PostureLiePhone  PostureBehaviorType = 3 // 躺卧玩手机
)

func (t PostureBehaviorType) GetByCode(code int) PostureBehaviorType {
	return PostureBehaviorType(code)
}

func (t PostureBehaviorType) Desc() string {
	switch t {
	case PostureHunch:
		return "弯腰驼背"
	case PostureLowHead:
		return "低头趴桌"
	case PostureLiePhone:
		return "躺卧玩手机"
	default:
		return "未知"
	}
}

// PostureStatus 姿态记录状态枚举
type PostureStatus int

const (
	PostureStatusNormal   PostureStatus = 1 // 正常有效
	PostureStatusInvalid  PostureStatus = 2 // 无效误识别
	PostureStatusArchived PostureStatus = 3 // 已归档
)

func (s PostureStatus) GetByCode(code int) PostureStatus {
	return PostureStatus(code)
}

func (s PostureStatus) Desc() string {
	switch s {
	case PostureStatusNormal:
		return "正常有效"
	case PostureStatusInvalid:
		return "无效误识别"
	case PostureStatusArchived:
		return "已归档"
	default:
		return "未知"
	}
}

// ChildPostureRecordDOEntity 儿童视觉不良姿态行为记录表
type ChildPostureRecordDOEntity struct {
	ID              int64                `json:"id" gorm:"primaryKey;autoIncrement"`
	DeviceID        int64                `json:"deviceId" gorm:"column:device_id;not null"`
	ChildID         int64                `json:"childId" gorm:"column:child_id;not null"`
	BehaviorType    PostureBehaviorType  `json:"behaviorType" gorm:"column:behavior_type;not null"`
	StartTime       time.Time            `json:"startTime" gorm:"column:start_time;not null"`
	EndTime         *time.Time           `json:"endTime" gorm:"column:end_time"`
	DurationSecond  int                  `json:"durationSecond" gorm:"column:duration_second;default:0"`
	RemindCount     int                  `json:"remindCount" gorm:"column:remind_count;default:0"`
	RemindContent   *string              `json:"remindContent" gorm:"column:remind_content;type:text"`
	IsCorrected     bool                 `json:"isCorrected" gorm:"column:is_corrected;default:false"`
	Status          PostureStatus        `json:"status" gorm:"column:status;default:1;not null"`
	ExtData         JSONB                `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt       time.Time            `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy       *int64               `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt       time.Time            `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy       *int64               `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt       *time.Time           `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (ChildPostureRecordDOEntity) TableName() string {
	return "child_posture_record"
}
