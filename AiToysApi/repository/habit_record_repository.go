package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// HabitRecordRepository 打卡记录表数据库操作
type HabitRecordRepository struct {
	db *gorm.DB
}

// NewHabitRecordRepository 创建打卡记录Repository实例
func NewHabitRecordRepository(db *gorm.DB) *HabitRecordRepository {
	return &HabitRecordRepository{db: db}
}

// Create 创建打卡记录
func (r *HabitRecordRepository) Create(ctx context.Context, record *entity.HabitRecordDOEntity) error {
	now := time.Now()
	record.CreatedAt = now
	record.UpdatedAt = now
	return r.db.WithContext(ctx).Create(record).Error
}

// GetByID 根据ID查询打卡记录
func (r *HabitRecordRepository) GetByID(ctx context.Context, id int64) (*entity.HabitRecordDOEntity, error) {
	var record entity.HabitRecordDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&record).Error
	if err != nil {
		return nil, err
	}
	return &record, nil
}

// GetByTaskIDAndDate 根据任务ID和日期查询打卡记录
func (r *HabitRecordRepository) GetByTaskIDAndDate(ctx context.Context, taskID int64, date time.Time) (*entity.HabitRecordDOEntity, error) {
	var record entity.HabitRecordDOEntity
	startOfDay := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, date.Location())
	endOfDay := startOfDay.Add(24 * time.Hour)

	err := r.db.WithContext(ctx).
		Where("task_id = ? AND complete_date >= ? AND complete_date < ? AND deleted_at IS NULL", taskID, startOfDay, endOfDay).
		First(&record).Error
	if err != nil {
		return nil, err
	}
	return &record, nil
}

// GetByTaskID 根据任务ID查询打卡记录列表
func (r *HabitRecordRepository) GetByTaskID(ctx context.Context, taskID int64, limit int) ([]*entity.HabitRecordDOEntity, error) {
	var records []*entity.HabitRecordDOEntity
	query := r.db.WithContext(ctx).
		Where("task_id = ? AND deleted_at IS NULL", taskID).
		Order("complete_date DESC")

	if limit > 0 {
		query = query.Limit(limit)
	}

	err := query.Find(&records).Error
	if err != nil {
		return nil, err
	}
	return records, nil
}

// GetByDateRange 根据日期范围查询打卡记录
func (r *HabitRecordRepository) GetByDateRange(ctx context.Context, taskID int64, startDate, endDate time.Time) ([]*entity.HabitRecordDOEntity, error) {
	var records []*entity.HabitRecordDOEntity
	err := r.db.WithContext(ctx).
		Where("task_id = ? AND complete_date >= ? AND complete_date <= ? AND deleted_at IS NULL", taskID, startDate, endDate).
		Order("complete_date ASC").
		Find(&records).Error
	if err != nil {
		return nil, err
	}
	return records, nil
}

// Update 更新打卡记录
func (r *HabitRecordRepository) Update(ctx context.Context, record *entity.HabitRecordDOEntity) error {
	record.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", record.ID).
		Updates(record).Error
}

// Finish 完成打卡
func (r *HabitRecordRepository) Finish(ctx context.Context, id int64, operatorID *int64) error {
	now := time.Now()
	updates := map[string]interface{}{
		"is_finish":   true,
		"finish_time": now,
		"updated_at":  now,
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.HabitRecordDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// Delete 软删除打卡记录
func (r *HabitRecordRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.HabitRecordDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// CountFinishedByDate 统计某日期完成打卡数量
func (r *HabitRecordRepository) CountFinishedByDate(ctx context.Context, date time.Time) (int64, error) {
	startOfDay := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, date.Location())
	endOfDay := startOfDay.Add(24 * time.Hour)

	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.HabitRecordDOEntity{}).
		Where("complete_date >= ? AND complete_date < ? AND is_finish = ? AND deleted_at IS NULL", startOfDay, endOfDay, true).
		Count(&count).Error
	return count, err
}

// HabitRecordListQuery 打卡记录列表查询条件
type HabitRecordListQuery struct {
	TaskID      *int64
	StartDate   *time.Time
	EndDate     *time.Time
	IsFinish    *bool
	Offset      int
	Limit       int
	OrderBy     string
	OrderDesc   bool
}
