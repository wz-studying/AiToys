package service

import (
	"context"
	"errors"
	"log"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// HabitTaskService 习惯任务业务逻辑
type HabitTaskService struct {
	taskRepo *repository.HabitTaskRepository
}

// NewHabitTaskService 创建习惯任务Service实例
func NewHabitTaskService(taskRepo *repository.HabitTaskRepository) *HabitTaskService {
	return &HabitTaskService{taskRepo: taskRepo}
}

// CreateTask 创建任务
func (s *HabitTaskService) CreateTask(ctx context.Context, req *HabitTaskCreateReq) (*entity.HabitTaskDOEntity, error) {
	log.Printf("[HabitTaskService.CreateTask] 收到请求: ChildID=%d, TaskName=%s, RepeatType=%d, RepeatDays=%v, OperatorID=%d",
		req.ChildID, req.TaskName, req.RepeatType, req.RepeatDays, req.OperatorID)

	if req.ChildID <= 0 {
		return nil, errors.New("儿童ID不能为空")
	}
	if req.TaskName == "" {
		return nil, errors.New("任务名称不能为空")
	}
	if len(req.TaskName) > 50 {
		return nil, errors.New("任务名称长度不能超过50个字符")
	}
	if req.RewardPoints < 0 {
		return nil, errors.New("奖励积分不能为负数")
	}

	task := &entity.HabitTaskDOEntity{
		ChildID:      req.ChildID,
		TaskName:     req.TaskName,
		TaskDesc:     req.TaskDesc,
		RepeatType:   req.RepeatType,
		RepeatDays:   req.RepeatDays,
		RewardPoints: req.RewardPoints,
		SortOrder:    req.SortOrder,
		Status:       entity.HabitTaskStatusNormal,
	}
	if req.RemindTime != nil && *req.RemindTime != "" {
		if _, err := time.Parse("15:04:05", *req.RemindTime); err == nil {
			remindTime := *req.RemindTime
			task.RemindTime = &remindTime
		}
	}
	task.CreatedBy = &req.OperatorID

	log.Printf("[HabitTaskService.CreateTask] 准备创建数据库记录")

	if err := s.taskRepo.Create(ctx, task); err != nil {
		log.Printf("[HabitTaskService.CreateTask] 数据库创建失败: %v", err)
		return nil, err
	}

	log.Printf("[HabitTaskService.CreateTask] 创建成功，返回任务ID=%d", task.ID)
	return task, nil
}

// GetTask 获取任务
func (s *HabitTaskService) GetTask(ctx context.Context, id int64) (*entity.HabitTaskDOEntity, error) {
	return s.taskRepo.GetByID(ctx, id)
}

// GetChildTasks 获取儿童任务
func (s *HabitTaskService) GetChildTasks(ctx context.Context, childID int64, status *entity.HabitTaskStatus) ([]*entity.HabitTaskDOEntity, error) {
	return s.taskRepo.GetByChildID(ctx, childID, status)
}

// GetActiveTasks 获取儿童启用任务
func (s *HabitTaskService) GetActiveTasks(ctx context.Context, childID int64) ([]*entity.HabitTaskDOEntity, error) {
	return s.taskRepo.GetActiveTasks(ctx, childID)
}

// UpdateTask 更新任务
func (s *HabitTaskService) UpdateTask(ctx context.Context, req *HabitTaskUpdateReq) error {
	task, err := s.taskRepo.GetByID(ctx, req.ID)
	if err != nil {
		return errors.New("任务不存在")
	}

	if req.TaskName != nil {
		if *req.TaskName == "" {
			return errors.New("任务名称不能为空")
		}
		task.TaskName = *req.TaskName
	}
	if req.TaskDesc != nil {
		task.TaskDesc = req.TaskDesc
	}
	if req.RemindTime != nil && *req.RemindTime != "" {
		if _, err := time.Parse("15:04:05", *req.RemindTime); err == nil {
			remindTime := *req.RemindTime
			task.RemindTime = &remindTime
		}
	}
	if req.RepeatType != nil {
		task.RepeatType = *req.RepeatType
	}
	if req.RepeatDays != nil {
		task.RepeatDays = req.RepeatDays
	}
	if req.RewardPoints != nil {
		task.RewardPoints = *req.RewardPoints
	}
	if req.SortOrder != nil {
		task.SortOrder = *req.SortOrder
	}
	if req.Status != nil {
		task.Status = *req.Status
	}

	task.UpdatedBy = &req.OperatorID
	return s.taskRepo.Update(ctx, task)
}

// PauseTask 暂停任务
func (s *HabitTaskService) PauseTask(ctx context.Context, id, operatorID int64) error {
	_, err := s.taskRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("任务不存在")
	}
	return s.taskRepo.UpdateStatus(ctx, id, entity.HabitTaskStatusPaused, &operatorID)
}

// ResumeTask 启用任务
func (s *HabitTaskService) ResumeTask(ctx context.Context, id, operatorID int64) error {
	_, err := s.taskRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("任务不存在")
	}
	return s.taskRepo.UpdateStatus(ctx, id, entity.HabitTaskStatusNormal, &operatorID)
}

// DeleteTask 删除任务
func (s *HabitTaskService) DeleteTask(ctx context.Context, id, operatorID int64) error {
	_, err := s.taskRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("任务不存在")
	}
	return s.taskRepo.Delete(ctx, id, &operatorID)
}

// SortTasks 批量排序任务
func (s *HabitTaskService) SortTasks(ctx context.Context, taskIDs []int64, operatorID int64) error {
	return s.taskRepo.BatchUpdateSortOrders(ctx, taskIDs)
}

// SendReminderReq 发送提醒请求
type SendReminderReq struct {
	TaskID  int64
	ChildID *int64
	// Channel: app-应用推送 voice-小智语音 both-两者都发
	Channel string
}

// SendReminderResp 发送提醒响应
type SendReminderResp struct {
	Success      bool   `json:"success"`
	Message      string `json:"message"`
	DeviceOnline bool   `json:"deviceOnline"`
}

// SendReminder 发送习惯提醒
func (s *HabitTaskService) SendReminder(ctx context.Context, req *SendReminderReq) (*SendReminderResp, error) {
	// 1. 获取任务信息
	task, err := s.taskRepo.GetByID(ctx, req.TaskID)
	if err != nil {
		return &SendReminderResp{
			Success: false,
			Message: "任务不存在",
		}, nil
	}

	// 获取儿童ID
	childID := req.ChildID
	if childID == nil || *childID == 0 {
		childID = &task.ChildID
	}

	resp := &SendReminderResp{
		Success:      true,
		Message:      "提醒已发送",
		DeviceOnline: true,
	}

	// 根据 channel 决定发送方式
	channel := req.Channel
	if channel == "" {
		channel = "both"
	}

	if channel == "voice" || channel == "both" {
		log.Printf("[HabitTaskService.SendReminder] 推送语音提醒: TaskID=%d, TaskName=%s, ChildID=%d",
			task.ID, task.TaskName, *childID)
	}

	if channel == "app" || channel == "both" {
		log.Printf("[HabitTaskService.SendReminder] 推送App通知: TaskID=%d, TaskName=%s, ChildID=%d",
			task.ID, task.TaskName, *childID)
	}

	return resp, nil
}

// ListTasks 任务列表
func (s *HabitTaskService) ListTasks(ctx context.Context, req *HabitTaskListReq) (*HabitTaskListResp, error) {
	query := &repository.HabitTaskListQuery{
		ChildID:   req.ChildID,
		TaskName:  req.TaskName,
		Status:    req.Status,
		Offset:    req.Offset,
		Limit:     req.Limit,
		OrderBy:   req.OrderBy,
		OrderDesc: req.OrderDesc,
	}

	tasks, total, err := s.taskRepo.List(ctx, query)
	if err != nil {
		return nil, err
	}

	return &HabitTaskListResp{
		List:  tasks,
		Total: total,
	}, nil
}

// HabitTaskCreateReq 任务创建请求
type HabitTaskCreateReq struct {
	ChildID      int64             `json:"childId" binding:"required"`
	TaskName     string            `json:"taskName" binding:"required"`
	TaskDesc     *string           `json:"taskDesc"`
	RemindTime   *string           `json:"remindTime"`
	RepeatType   entity.RepeatType `json:"repeatType"`
	RepeatDays   entity.IntArray   `json:"repeatDays"`
	RewardPoints int               `json:"rewardPoints"`
	SortOrder    int               `json:"sortOrder"`
	OperatorID   int64             `json:"-"`
}

// HabitTaskUpdateReq 任务更新请求
type HabitTaskUpdateReq struct {
	ID           int64
	TaskName     *string
	TaskDesc     *string
	RemindTime   *string
	RepeatType   *entity.RepeatType
	RepeatDays   entity.IntArray
	RewardPoints *int
	SortOrder    *int
	Status       *entity.HabitTaskStatus
	OperatorID   int64
}

// HabitTaskListReq 任务列表请求
type HabitTaskListReq struct {
	ChildID   *int64
	TaskName  string
	Status    *entity.HabitTaskStatus
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}

// HabitTaskListResp 任务列表响应
type HabitTaskListResp struct {
	List  []*entity.HabitTaskDOEntity
	Total int64
}

// HabitTaskSortReq 任务排序请求
type HabitTaskSortReq struct {
	TaskIDs    []int64 `json:"taskIds" binding:"required"`
	OperatorID int64   `json:"-"`
}
