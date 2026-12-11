package service

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"

	"gorm.io/gorm"
)

// HabitRecordService 打卡记录业务逻辑
type HabitRecordService struct {
	db         *gorm.DB
	recordRepo *repository.HabitRecordRepository
	taskRepo   *repository.HabitTaskRepository
	pointsRepo *repository.ChildPointsRepository
	transRepo  *repository.PointsTransactionRepository
}

// NewHabitRecordService 创建打卡记录Service实例
func NewHabitRecordService(
	db *gorm.DB,
	recordRepo *repository.HabitRecordRepository,
	taskRepo *repository.HabitTaskRepository,
	pointsRepo *repository.ChildPointsRepository,
	transRepo *repository.PointsTransactionRepository,
) *HabitRecordService {
	return &HabitRecordService{
		db:         db,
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
		return nil, ErrNotFound
	}
	if task.Status != entity.HabitTaskStatusNormal {
		return nil, errors.New("任务未启用，无法打卡")
	}

	now := time.Now()
	existing, _ := s.recordRepo.GetByTaskIDAndDate(ctx, req.TaskID, now)
	if existing != nil && existing.IsFinish {
		return nil, ErrAlreadyCheckedIn
	}

	err = s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		recordRepo := s.recordRepo.WithTx(tx)
		pointsRepo := s.pointsRepo.WithTx(tx)
		transRepo := s.transRepo.WithTx(tx)

		if existing == nil {
			existing = &entity.HabitRecordDOEntity{
				TaskID:       req.TaskID,
				CompleteDate: now,
				IsFinish:     true,
				FinishTime:   &now,
			}
			existing.CreatedBy = &req.OperatorID
			if err := recordRepo.Create(ctx, existing); err != nil {
				return err
			}
		} else {
			if err := recordRepo.Finish(ctx, existing.ID, &req.OperatorID); err != nil {
				return err
			}
			existing.IsFinish = true
			existing.FinishTime = &now
		}

		if task.RewardPoints <= 0 {
			return nil
		}

		// 账户可能尚未创建（历史数据），先确保存在再累加。
		if _, err := pointsRepo.GetOrCreate(ctx, task.ChildID); err != nil {
			return err
		}
		if err := pointsRepo.AddPoints(ctx, task.ChildID, task.RewardPoints, &req.OperatorID); err != nil {
			return err
		}

		trans := &entity.PointsTransactionDOEntity{
			ChildID: task.ChildID,
			Amount:  task.RewardPoints,
			Type:    entity.PointsTypeTaskReward,
			RefID:   &existing.ID,
			Remark:  stringPtr("任务奖励：" + task.TaskName),
		}
		trans.CreatedBy = &req.OperatorID
		return transRepo.Create(ctx, trans)
	})
	if err != nil {
		return nil, err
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

// GetTodaySummary 获取今日打卡汇总
func (s *HabitRecordService) GetTodaySummary(ctx context.Context, childID int64) (*TodaySummary, error) {
	now := time.Now()

	// 获取该儿童所有启用任务
	tasks, err := s.taskRepo.GetActiveTasks(ctx, childID)
	if err != nil {
		return nil, err
	}

	// 计算今日应完成任务（按 repeatRule）
	todayTasks := filterTodayTasks(tasks)
	totalDue := len(todayTasks)

	// 获取今日已完成记录
	records, _ := s.recordRepo.GetChildRecordsByDate(ctx, childID, now)
	completedCount := int64(0)
	for _, r := range records {
		if r.IsFinish {
			completedCount++
		}
	}

	completedTaskIDs := make(map[int64]bool)
	for _, r := range records {
		if r.IsFinish {
			completedTaskIDs[r.TaskID] = true
		}
	}

	var totalPoints int64 = 0
	for _, t := range tasks {
		if t.Status == entity.HabitTaskStatusNormal {
			totalPoints += int64(t.RewardPoints)
		}
	}

	return &TodaySummary{
		ChildID:          childID,
		Date:             now.Format("2006-01-02"),
		TotalDue:         totalDue,
		CompletedCount:   int(completedCount),
		CompletionRate:   float64(0),
		TotalPoints:      int(totalPoints),
		CompletedTaskIDs: completedTaskIDs,
	}, nil
}

// GetMonthCalendar 获取月历打卡数据
func (s *HabitRecordService) GetMonthCalendar(ctx context.Context, childID int64, year, month int) (*MonthCalendarResp, error) {
	start := time.Date(year, time.Month(month), 1, 0, 0, 0, 0, time.Local)
	end := start.AddDate(0, 1, -1)

	// 获取完成打卡的所有日期
	completedDays, err := s.recordRepo.GetMonthCompletedDays(ctx, childID, year, month)
	if err != nil {
		return nil, err
	}

	// 获取该月总天数
	daysInMonth := end.Day()
	firstWeekday := int(start.Weekday()) // 0=周日

	days := make([]CalendarDayVO, 0, 42)
	// 填充上月末尾空白
	for i := 0; i < firstWeekday; i++ {
		prevDate := start.AddDate(0, 0, -(firstWeekday - i))
		days = append(days, CalendarDayVO{
			Day:            prevDate.Day(),
			Date:           prevDate.Format("2006-01-02"),
			IsCurrentMonth: false,
		})
	}
	// 当月
	now := time.Now()
	for d := 1; d <= daysInMonth; d++ {
		date := time.Date(year, time.Month(month), d, 0, 0, 0, 0, time.Local)
		dateStr := date.Format("2006-01-02")
		isToday := date.Year() == now.Year() && date.Month() == now.Month() && date.Day() == now.Day()
		days = append(days, CalendarDayVO{
			Day:            d,
			Date:           dateStr,
			IsCompleted:    completedDays[dateStr],
			IsToday:        isToday,
			IsCurrentMonth: true,
		})
	}
	// 填充下月空白（凑满6行42格）
	remaining := 42 - len(days)
	for d := 1; d <= remaining; d++ {
		nextDate := end.AddDate(0, 0, d)
		days = append(days, CalendarDayVO{
			Day:            nextDate.Day(),
			Date:           nextDate.Format("2006-01-02"),
			IsCurrentMonth: false,
		})
	}

	return &MonthCalendarResp{
		Year:  year,
		Month: month,
		Days:  days,
	}, nil
}

// filterTodayTasks 按 repeatRule 过滤今日应完成任务
func filterTodayTasks(tasks []*entity.HabitTaskDOEntity) []*entity.HabitTaskDOEntity {
	now := time.Now()
	weekday := int(now.Weekday()) // 0=周日
	dayOfMonth := now.Day()

	var result []*entity.HabitTaskDOEntity
	for _, t := range tasks {
		if t.Status != entity.HabitTaskStatusNormal {
			continue
		}
		switch t.RepeatType {
		case entity.RepeatTypeDaily:
			result = append(result, t)
		case entity.RepeatTypeWeekly:
			for _, d := range t.RepeatDays {
				if d == weekday {
					result = append(result, t)
					break
				}
			}
		case entity.RepeatTypeMonthly:
			for _, d := range t.RepeatDays {
				if d == dayOfMonth {
					result = append(result, t)
					break
				}
			}
		}
	}
	return result
}

// TodaySummary 今日打卡汇总
type TodaySummary struct {
	ChildID          int64          `json:"childId"`
	Date             string         `json:"date"`
	TotalDue         int            `json:"totalDue"`
	CompletedCount   int            `json:"completedCount"`
	CompletionRate   float64        `json:"completionRate"`
	TotalPoints      int            `json:"totalPoints"`
	CompletedTaskIDs map[int64]bool `json:"completedTaskIds"`
}

// CalendarDayVO 日历日 VO
type CalendarDayVO struct {
	Day            int    `json:"day"`
	Date           string `json:"date"`
	IsCompleted    bool   `json:"isCompleted"`
	IsToday        bool   `json:"isToday"`
	IsCurrentMonth bool   `json:"isCurrentMonth"`
}

// MonthCalendarResp 月历响应
type MonthCalendarResp struct {
	Year  int             `json:"year"`
	Month int             `json:"month"`
	Days  []CalendarDayVO `json:"days"`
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
	TaskID     int64 `json:"taskId" binding:"required"`
	OperatorID int64 `json:"-"`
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
