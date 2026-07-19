package service

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// HabitRecordService 打卡记录业务逻辑
type HabitRecordService struct {
	recordRepo *repository.HabitRecordRepository
	taskRepo   *repository.HabitTaskRepository
	pointsRepo *repository.ChildPointsRepository
	transRepo  *repository.PointsTransactionRepository
}

// NewHabitRecordService 创建打卡记录Service实例
func NewHabitRecordService(
	recordRepo *repository.HabitRecordRepository,
	taskRepo *repository.HabitTaskRepository,
	pointsRepo *repository.ChildPointsRepository,
	transRepo *repository.PointsTransactionRepository,
) *HabitRecordService {
	return &HabitRecordService{
		recordRepo: recordRepo,
		taskRepo:   taskRepo,
		pointsRepo: pointsRepo,
		transRepo:  transRepo,
	}
}

// CheckIn 打卡
func (s *HabitRecordService) CheckIn(ctx context.Context, req *HabitCheckInReq) (*entity.HabitRecordDOEntity, error) {
	if req.TaskID <= 0 {
		return nil, errors.New("任务ID不能为空")
	}
	if req.OperatorID <= 0 {
		return nil, errors.New("操作人ID不能为空")
	}

	task, err := s.taskRepo.GetByID(ctx, req.TaskID)
	if err != nil {
		return nil, errors.New("任务不存在")
	}
	if task.Status != entity.HabitTaskStatusNormal {
		return nil, errors.New("任务未启用，无法打卡")
	}

	now := time.Now()
	existing, _ := s.recordRepo.GetByTaskIDAndDate(ctx, req.TaskID, now)
	if existing != nil && existing.IsFinish {
		return nil, errors.New("今日已打卡")
	}

	if existing == nil {
		existing = &entity.HabitRecordDOEntity{
			TaskID:       req.TaskID,
			CompleteDate: now,
			IsFinish:     true,
			FinishTime:   &now,
		}
		existing.CreatedBy = &req.OperatorID
		if err := s.recordRepo.Create(ctx, existing); err != nil {
			return nil, err
		}
	} else {
		if err := s.recordRepo.Finish(ctx, existing.ID, &req.OperatorID); err != nil {
			return nil, err
		}
		existing.IsFinish = true
		existing.FinishTime = &now
	}

	if task.RewardPoints > 0 {
		_ = s.pointsRepo.AddPoints(ctx, task.ChildID, task.RewardPoints, &req.OperatorID)
		trans := &entity.PointsTransactionDOEntity{
			ChildID: task.ChildID,
			Amount:  task.RewardPoints,
			Type:    entity.PointsTypeTaskReward,
			RefID:   &existing.ID,
			Remark:  stringPtr("任务奖励：" + task.TaskName),
		}
		trans.CreatedBy = &req.OperatorID
		_ = s.transRepo.Create(ctx, trans)
	}

	return existing, nil
}

// GetRecord 获取打卡记录
func (s *HabitRecordService) GetRecord(ctx context.Context, id int64) (*entity.HabitRecordDOEntity, error) {
	return s.recordRepo.GetByID(ctx, id)
}

// GetTaskRecords 获取任务的打卡记录
func (s *HabitRecordService) GetTaskRecords(ctx context.Context, taskID int64, limit int) ([]*entity.HabitRecordDOEntity, error) {
	return s.recordRepo.GetByTaskID(ctx, taskID, limit)
}

// GetDateRangeRecords 获取日期范围内的记录
func (s *HabitRecordService) GetDateRangeRecords(ctx context.Context, taskID int64, start, end time.Time) ([]*entity.HabitRecordDOEntity, error) {
	return s.recordRepo.GetByDateRange(ctx, taskID, start, end)
}

// UpdateRecord 更新记录
func (s *HabitRecordService) UpdateRecord(ctx context.Context, req *HabitRecordUpdateReq) error {
	record, err := s.recordRepo.GetByID(ctx, req.ID)
	if err != nil {
		return errors.New("打卡记录不存在")
	}

	if req.IsFinish != nil {
		record.IsFinish = *req.IsFinish
		if *req.IsFinish {
			now := time.Now()
			record.FinishTime = &now
		} else {
			record.FinishTime = nil
		}
	}
	if req.FinishTime != nil {
		record.FinishTime = req.FinishTime
	}

	record.UpdatedBy = &req.OperatorID
	return s.recordRepo.Update(ctx, record)
}

// DeleteRecord 删除记录
func (s *HabitRecordService) DeleteRecord(ctx context.Context, id, operatorID int64) error {
	_, err := s.recordRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("打卡记录不存在")
	}
	return s.recordRepo.Delete(ctx, id, &operatorID)
}

// HabitCheckInReq 打卡请求
type HabitCheckInReq struct {
	TaskID     int64
	OperatorID int64
}

// HabitRecordUpdateReq 记录更新请求
type HabitRecordUpdateReq struct {
	ID         int64
	IsFinish   *bool
	FinishTime *time.Time
	OperatorID int64
}

// stringPtr 字符串指针辅助函数
func stringPtr(s string) *string {
	return &s
}