package entity

import "time"

// RetentionPolicyStatus 策略状态枚举
type RetentionPolicyStatus int

const (
	RetentionPolicyEnabled    RetentionPolicyStatus = 1 // 启用
	RetentionPolicyDisabled  RetentionPolicyStatus = 2 // 停用
	RetentionPolicyMaintenance RetentionPolicyStatus = 3 // 维护中
)

func (s RetentionPolicyStatus) GetByCode(code int) RetentionPolicyStatus {
	return RetentionPolicyStatus(code)
}

func (s RetentionPolicyStatus) Desc() string {
	switch s {
	case RetentionPolicyEnabled:
		return "启用"
	case RetentionPolicyDisabled:
		return "停用"
	case RetentionPolicyMaintenance:
		return "维护中"
	default:
		return "未知"
	}
}

// DataRetentionPolicyDOEntity 数据清理策略表
type DataRetentionPolicyDOEntity struct {
	ID                int64                   `json:"id" gorm:"primaryKey;autoIncrement"`
	TableName         string                  `json:"tableName" gorm:"column:table_name;size:50;not null"`
	TableDisplayName  string                  `json:"tableDisplayName" gorm:"column:table_display_name;size:100;not null"`
	RetentionDays     int                     `json:"retentionDays" gorm:"column:retention_days;default:365;not null"`
	ArchiveEnabled    bool                    `json:"archiveEnabled" gorm:"column:archive_enabled;default:false"`
	AutoCleanEnabled  bool                    `json:"autoCleanEnabled" gorm:"column:auto_clean_enabled;default:false"`
	CleanBatchSize    int                     `json:"cleanBatchSize" gorm:"column:clean_batch_size;default:1000"`
	CleanCron         *string                 `json:"cleanCron" gorm:"column:clean_cron;size:50"`
	LastCleanAt       *string                 `json:"lastCleanAt" gorm:"column:last_clean_at"`
	LastArchiveAt     *string                 `json:"lastArchiveAt" gorm:"column:last_archive_at"`
	CleanCondition    *string                 `json:"cleanCondition" gorm:"column:clean_condition;type:text"`
	ArchiveTableName  *string                 `json:"archiveTableName" gorm:"column:archive_table_name;size:50"`
	Status            RetentionPolicyStatus  `json:"status" gorm:"column:status;default:1"`
	ExtData           JSONB                   `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt         time.Time               `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy         *int64                  `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt         time.Time               `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy         *int64                  `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt         *time.Time              `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (DataRetentionPolicyDOEntity) TableName() string {
	return "data_retention_policy"
}
