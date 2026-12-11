package handler

import (
	"time"

	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// DailyStatsHandler 每日统计HTTP处理器
type DailyStatsHandler struct {
	pointsSvc  *service.ChildPointsService
	emotionSvc *service.EmotionService
	recordSvc  *service.HabitRecordService
}

// NewDailyStatsHandler 创建每日统计Handler
func NewDailyStatsHandler(
	pointsSvc *service.ChildPointsService,
	emotionSvc *service.EmotionService,
	recordSvc *service.HabitRecordService,
) *DailyStatsHandler {
	return &DailyStatsHandler{
		pointsSvc:  pointsSvc,
		emotionSvc: emotionSvc,
		recordSvc:  recordSvc,
	}
}

// DailyStats 每日统计数据结构
type DailyStats struct {
	ChildID      int64               `json:"childId"`
	Date         string              `json:"date"`
	HabitSummary *HabitSummaryResult `json:"habitSummary"`
	TodayPoints  int                 `json:"todayPoints"`
	Emotion      *EmotionResult      `json:"emotion"`
}

// HabitSummaryResult 习惯打卡汇总
type HabitSummaryResult struct {
	TotalDue       int     `json:"totalDue"`
	CompletedCount int     `json:"completedCount"`
	TotalPoints    int     `json:"totalPoints"`
	CompletionRate float64 `json:"completionRate"`
}

// EmotionResult 情绪数据
type EmotionResult struct {
	Tag        string `json:"tag"`
	Note       string `json:"note,omitempty"`
	RecordedAt string `json:"recordedAt"`
}

// GetDailyStats 获取每日统计数据
func (h *DailyStatsHandler) GetDailyStats(c *gin.Context) {
	childIDStr := c.Query("childId")
	dateStr := c.Query("date")

	var childID int64
	if _, err := scanInt64(childIDStr, &childID); err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	var date time.Time
	var err error
	if dateStr != "" {
		date, err = time.Parse("2006-01-02", dateStr)
		if err != nil {
			Fail(c, 40001, "日期格式错误，请使用 YYYY-MM-DD")
			return
		}
	} else {
		date = time.Now()
	}

	stats := &DailyStats{
		ChildID: childID,
		Date:    date.Format("2006-01-02"),
	}

	// 获取习惯打卡汇总
	summary, err := h.recordSvc.GetTodaySummary(c.Request.Context(), childID)
	if err == nil && summary != nil {
		stats.HabitSummary = &HabitSummaryResult{
			TotalDue:       summary.TotalDue,
			CompletedCount: summary.CompletedCount,
			TotalPoints:    summary.TotalPoints,
		}
		if summary.TotalDue > 0 {
			stats.HabitSummary.CompletionRate = float64(summary.CompletedCount) / float64(summary.TotalDue)
		}
	}

	// 获取今日积分
	points, err := h.pointsSvc.GetPoints(c.Request.Context(), childID)
	if err == nil && points != nil {
		stats.TodayPoints = int(points.TotalPoints - points.UsedPoints)
	}

	// 获取今日情绪
	emotion, err := h.emotionSvc.GetTodayEmotion(c.Request.Context(), childID)
	if err == nil && emotion != nil {
		stats.Emotion = &EmotionResult{
			// Tag 是展示用的情绪标签，取中文描述而非枚举数值
			Tag: emotion.EmotionType.Desc(),
		}
		if emotion.EventText != nil {
			stats.Emotion.Note = *emotion.EventText
		}
		if !emotion.CreatedAt.IsZero() {
			stats.Emotion.RecordedAt = emotion.CreatedAt.Format(time.RFC3339)
		}
	}

	Success(c, stats)
}
