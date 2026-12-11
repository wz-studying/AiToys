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

// WithTx 返回绑定到指定事务的副本。
func (r *HabitRecordRepository) WithTx(tx *gorm.DB) *HabitRecordRepository {
	return &HabitRecordRepository{db: tx}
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
	TaskID    *int64
	StartDate *time.Time
	EndDate   *time.Time
	IsFinish  *bool
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}

// GetChildRecordsByDate 获取儿童某日所有打卡记录
func (r *HabitRecordRepository) GetChildRecordsByDate(ctx context.Context, childID int64, date time.Time) ([]*entity.HabitRecordDOEntity, error) {
	startOfDay := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, date.Location())
	endOfDay := startOfDay.Add(24 * time.Hour)

	var records []*entity.HabitRecordDOEntity
	err := r.db.WithContext(ctx).
		Joins("JOIN habit_task ON habit_task.id = habit_record.task_id").
		Where("habit_task.child_id = ? AND habit_record.complete_date >= ? AND habit_record.complete_date < ? AND habit_record.deleted_at IS NULL",
			childID, startOfDay, endOfDay).
		Order("habit_record.complete_date ASC").
		Find(&records).Error
	if err != nil {
		return nil, err
	}
	return records, nil
}

// CountCompletedInRange 统计日期范围内完成打卡的天数
func (r *HabitRecordRepository) CountCompletedInRange(ctx context.Context, childID int64, startDate, endDate time.Time) (int64, error) {
	start := time.Date(startDate.Year(), startDate.Month(), startDate.Day(), 0, 0, 0, 0, startDate.Location())
	end := time.Date(endDate.Year(), endDate.Month(), endDate.Day(), 23, 59, 59, 0, endDate.Location())

	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.HabitRecordDOEntity{}).
		Joins("JOIN habit_task ON habit_task.id = habit_record.task_id").
		Where("habit_task.child_id = ? AND habit_record.complete_date >= ? AND habit_record.complete_date <= ? AND habit_record.is_finish = ? AND habit_record.deleted_at IS NULL",
			childID, start, end, true).
		Count(&count).Error
	return count, err
}

// GetMonthCompletedDays 获取某月已完成打卡的所有日期
func (r *HabitRecordRepository) GetMonthCompletedDays(ctx context.Context, childID int64, year, month int) (map[string]bool, error) {
	start := time.Date(year, time.Month(month), 1, 0, 0, 0, 0, time.Local)
	end := start.AddDate(0, 1, -1)
	end = time.Date(end.Year(), end.Month(), end.Day(), 23, 59, 59, 0, time.Local)

	var records []*entity.HabitRecordDOEntity
	err := r.db.WithContext(ctx).
		Model(&entity.HabitRecordDOEntity{}).
		Joins("JOIN habit_task ON habit_task.id = habit_record.task_id").
		Where("habit_task.child_id = ? AND habit_record.complete_date >= ? AND habit_record.complete_date <= ? AND habit_record.is_finish = ? AND habit_record.deleted_at IS NULL",
			childID, start, end, true).
		Find(&records).Error
	if err != nil {
		return nil, err
	}

	result := make(map[string]bool)
	for _, rec := range records {
		dateStr := rec.CompleteDate.Format("2006-01-02")
		result[dateStr] = true
	}
	return result, nil
}
