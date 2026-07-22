package repository

import (
	"context"
	"log"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// HabitTaskRepository 习惯任务表数据库操作
type HabitTaskRepository struct {
	db *gorm.DB
}

// NewHabitTaskRepository 创建习惯任务Repository实例
func NewHabitTaskRepository(db *gorm.DB) *HabitTaskRepository {
	return &HabitTaskRepository{db: db}
}

// Create 创建习惯任务
func (r *HabitTaskRepository) Create(ctx context.Context, task *entity.HabitTaskDOEntity) error {
	now := time.Now()
	task.CreatedAt = now
	task.UpdatedAt = now

	log.Printf("[HabitTaskRepository.Create] 准备创建任务: ChildID=%d, TaskName=%s, RepeatType=%d, RepeatDays=%v, Status=%d",
		task.ChildID, task.TaskName, task.RepeatType, task.RepeatDays, task.Status)

	// 使用 Session 开启 SQL 日志，查看实际执行的 SQL
	result := r.db.WithContext(ctx).Session(&gorm.Session{
		Logger: logger.Default.LogMode(logger.Info),
	}).Create(task)

	if result.Error != nil {
		log.Printf("[HabitTaskRepository.Create] 创建失败: %v, 影响行数: %d, SQL: %s",
			result.Error, result.RowsAffected, result.Statement.SQL.String())
		return result.Error
	}

	log.Printf("[HabitTaskRepository.Create] 创建成功: ID=%d, 影响行数: %d, SQL: %s",
		task.ID, result.RowsAffected, result.Statement.SQL.String())
	return nil
}

// GetByID 根据ID查询任务
func (r *HabitTaskRepository) GetByID(ctx context.Context, id int64) (*entity.HabitTaskDOEntity, error) {
	var task entity.HabitTaskDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&task).Error
	if err != nil {
		return nil, err
	}
	return &task, nil
}

// GetByChildID 根据儿童ID查询任务列表
func (r *HabitTaskRepository) GetByChildID(ctx context.Context, childID int64, status *entity.HabitTaskStatus) ([]*entity.HabitTaskDOEntity, error) {
	var tasks []*entity.HabitTaskDOEntity
	db := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID)

	if status != nil {
		db = db.Where("status = ?", *status)
	}

	err := db.Order("sort_order ASC, created_at DESC").Find(&tasks).Error
	if err != nil {
		return nil, err
	}
	return tasks, nil
}

// GetActiveTasks 获取儿童的所有启用任务
func (r *HabitTaskRepository) GetActiveTasks(ctx context.Context, childID int64) ([]*entity.HabitTaskDOEntity, error) {
	return r.GetByChildID(ctx, childID, entity.HabitTaskStatusPtr(entity.HabitTaskStatusNormal))
}

// Update 更新任务
func (r *HabitTaskRepository) Update(ctx context.Context, task *entity.HabitTaskDOEntity) error {
	task.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", task.ID).
		Updates(task).Error
}

// UpdateStatus 更新任务状态
func (r *HabitTaskRepository) UpdateStatus(ctx context.Context, id int64, status entity.HabitTaskStatus, operatorID *int64) error {
	updates := map[string]interface{}{
		"status":     status,
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.HabitTaskDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// Delete 软删除任务
func (r *HabitTaskRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.HabitTaskDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// List 查询任务列表
func (r *HabitTaskRepository) List(ctx context.Context, query *HabitTaskListQuery) ([]*entity.HabitTaskDOEntity, int64, error) {
	var tasks []*entity.HabitTaskDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.HabitTaskDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.ChildID != nil {
			db = db.Where("child_id = ?", *query.ChildID)
		}
		if query.TaskName != "" {
			db = db.Where("task_name LIKE ?", "%"+query.TaskName+"%")
		}
		if query.Status != nil {
			db = db.Where("status = ?", *query.Status)
		}
	}

	err := db.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	if query != nil && query.Offset > 0 {
		db = db.Offset(query.Offset)
	}
	if query != nil && query.Limit > 0 {
		db = db.Limit(query.Limit)
	} else {
		db = db.Limit(20)
	}

	db = db.Order("sort_order ASC, created_at DESC")

	err = db.Find(&tasks).Error
	if err != nil {
		return nil, 0, err
	}

	return tasks, total, nil
}

// CountByChildID 统计儿童的任务数量
func (r *HabitTaskRepository) CountByChildID(ctx context.Context, childID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.HabitTaskDOEntity{}).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Count(&count).Error
	return count, err
}

// BatchUpdateSortOrders 批量更新任务排序
func (r *HabitTaskRepository) BatchUpdateSortOrders(ctx context.Context, orders []int64) error {
	if len(orders) == 0 {
		return nil
	}
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		for i, id := range orders {
			if err := tx.Model(&entity.HabitTaskDOEntity{}).
				Where("id = ? AND deleted_at IS NULL", id).
				Updates(map[string]interface{}{"sort_order": i, "updated_at": time.Now()}).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

// HabitTaskListQuery 任务列表查询条件
type HabitTaskListQuery struct {
	ChildID   *int64
	TaskName  string
	Status    *entity.HabitTaskStatus
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}
