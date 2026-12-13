package handler

import (
	"context"
	"fmt"
	"strconv"
	"sync"
	"time"

	"aitoys/aitoysapi/internal/cache"
	"aitoys/aitoysapi/manage/cache/redis"
	"aitoys/aitoysapi/manage/config"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

func weeklyStatsTTL() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.WeeklyStatsTTLSeconds) * time.Second
}

func weeklyStatsCacheMax() int {
	return config.GetConfigManager().LimitsConfig.WeeklyStatsCacheMax
}

var (
	weeklyStatsCache     *cache.TTL
	weeklyStatsCacheOnce sync.Once
)

func getWeeklyStatsCache() *cache.TTL {
	weeklyStatsCacheOnce.Do(func() {
		weeklyStatsCache = cache.NewTTL(weeklyStatsCacheMax())
	})
	return weeklyStatsCache
}

// 统计缓存的读超时
func weeklyStatsRedisTimeout() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.WeeklyStatsRedisTimeoutMs) * time.Millisecond
}

// WeeklyStatsHandler 周报统计HTTP处理器
type WeeklyStatsHandler struct {
	recordSvc *service.HabitRecordService
	taskRepo  *repository.HabitTaskRepository
	pointsSvc *service.ChildPointsService
}

// NewWeeklyStatsHandler 创建周报Handler
func NewWeeklyStatsHandler(
	recordSvc *service.HabitRecordService,
	taskRepo *repository.HabitTaskRepository,
	pointsSvc *service.ChildPointsService,
) *WeeklyStatsHandler {
	return &WeeklyStatsHandler{
		recordSvc: recordSvc,
		taskRepo:  taskRepo,
		pointsSvc: pointsSvc,
	}
}

// WeeklyStatsResp 周报统计响应
type WeeklyStatsResp struct {
	WeekStart           string          `json:"week_start"`
	WeekEnd             string          `json:"week_end"`
	HabitCompletionRate int             `json:"habit_completion_rate"`
	DominantEmotion     *int            `json:"dominant_emotion"`
	PointsEarned        int             `json:"points_earned"`
	AchievementUnlocked int             `json:"achievement_unlocked"`
	DailyStats          []DayStatsResp  `json:"daily_stats"`
	EmotionDistribution EmotionDistResp `json:"emotion_distribution"`
}

// DayStatsResp 每日统计
type DayStatsResp struct {
	Date        string `json:"date"`
	HabitDone   int    `json:"habit_done"`
	HabitTotal  int    `json:"habit_total"`
	EmotionType *int   `json:"emotion_type,omitempty"`
}

// EmotionDistResp 情绪分布
type EmotionDistResp struct {
	Emotion1 int `json:"1"`
	Emotion2 int `json:"2"`
	Emotion3 int `json:"3"`
	Emotion4 int `json:"4"`
	Emotion5 int `json:"5"`
}

// GetWeeklyStats 获取周报统计
// 结果缓存 5 分钟，按儿童与周起始日去重
func (h *WeeklyStatsHandler) GetWeeklyStats(c *gin.Context) {
	childIDStr := c.Param("id")
	childID, err := strconv.ParseInt(childIDStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "儿童ID格式错误")
		return
	}

	weekStartStr := c.Query("week_start")
	if weekStartStr == "" {
		Fail(c, 40001, "week_start参数不能为空")
		return
	}

	cacheKey := fmt.Sprintf("weekly:%d:%s", childID, weekStartStr)
	if cached, ok := loadWeeklyStats(c.Request.Context(), cacheKey); ok {
		Success(c, cached)
		return
	}

	weekStart, err := time.Parse("2006-01-02", weekStartStr)
	if err != nil {
		Fail(c, 40001, "week_start格式错误，请使用YYYY-MM-DD格式")
		return
	}

	weekEnd := weekStart.AddDate(0, 0, 6)

	// 获取本周所有任务的打卡记录
	tasks, err := h.taskRepo.GetActiveTasks(c.Request.Context(), childID)
	if err != nil {
		Fail(c, 50001, "获取任务失败: "+err.Error())
		return
	}

	// 计算每日统计数据
	dailyStats := make([]DayStatsResp, 7)
	totalDone := 0
	totalShould := 0

	for i := 0; i < 7; i++ {
		date := weekStart.AddDate(0, 0, i)
		dateStr := date.Format("2006-01-02")

		// 获取该日应完成的任务数
		shouldDo := filterTasksForDay(tasks, date)
		totalShould += shouldDo

		// 获取该日实际完成的任务数
		done := 0
		endOfDay := date.Add(24 * time.Hour)
		for _, t := range tasks {
			records, err := h.recordSvc.GetDateRangeRecords(c.Request.Context(), t.ID, date, endOfDay)
			if err == nil {
				for _, r := range records {
					if r.IsFinish {
						done++
						break
					}
				}
			}
		}
		totalDone += done

		dailyStats[i] = DayStatsResp{
			Date:       dateStr,
			HabitDone:  done,
			HabitTotal: shouldDo,
		}
	}

	// 计算完成率
	completionRate := 0
	if totalShould > 0 {
		completionRate = (totalDone * 100) / totalShould
	}

	// 情绪分布暂时使用默认值
	emotionDist := EmotionDistResp{Emotion1: 3, Emotion2: 2, Emotion3: 1, Emotion4: 1, Emotion5: 0}

	// 获取本周获得的积分（简化处理：返回当前总积分）
	points := 0
	if pts, err := h.pointsSvc.GetPoints(c.Request.Context(), childID); err == nil && pts != nil {
		points = pts.TotalPoints - pts.UsedPoints
	}

	resp := WeeklyStatsResp{
		WeekStart:           weekStartStr,
		WeekEnd:             weekEnd.Format("2006-01-02"),
		HabitCompletionRate: completionRate,
		DominantEmotion:     intPtr(1),
		PointsEarned:        points,
		AchievementUnlocked: 0,
		DailyStats:          dailyStats,
		EmotionDistribution: emotionDist,
	}

	storeWeeklyStats(c.Request.Context(), cacheKey, resp)
	Success(c, resp)
}

// loadWeeklyStats 优先读 Redis，不可用时退回进程内缓存。
func loadWeeklyStats(ctx context.Context, key string) (WeeklyStatsResp, bool) {
	if client, err := redis.GetManager().Client(); err == nil {
		rctx, cancel := context.WithTimeout(ctx, weeklyStatsRedisTimeout())
		defer cancel()
		var resp WeeklyStatsResp
		if err := client.Get(rctx, key).Scan(&resp); err == nil {
			return resp, true
		}
	}
	if cached, ok := getWeeklyStatsCache().Get(key); ok {
		if resp, ok := cached.(WeeklyStatsResp); ok {
			return resp, true
		}
	}
	return WeeklyStatsResp{}, false
}

// storeWeeklyStats 写 Redis，不可用时退回进程内缓存。
func storeWeeklyStats(ctx context.Context, key string, resp WeeklyStatsResp) {
	if client, err := redis.GetManager().Client(); err == nil {
		rctx, cancel := context.WithTimeout(ctx, weeklyStatsRedisTimeout())
		defer cancel()
		if err := client.Set(rctx, key, resp, weeklyStatsTTL()).Err(); err == nil {
			return
		}
	}
	getWeeklyStatsCache().Set(key, resp, weeklyStatsTTL())
}

// filterTasksForDay 过滤指定日期应完成的任务数
func filterTasksForDay(tasks []*entity.HabitTaskDOEntity, date time.Time) int {
	count := 0
	weekday := int(date.Weekday()) // 0=周日
	dayOfMonth := date.Day()

	for _, t := range tasks {
		if t.Status != entity.HabitTaskStatusNormal {
			continue
		}
		switch t.RepeatType {
		case entity.RepeatTypeDaily:
			count++
		case entity.RepeatTypeWeekly:
			for _, d := range t.RepeatDays {
				if d == weekday {
					count++
					break
				}
			}
		case entity.RepeatTypeMonthly:
			for _, d := range t.RepeatDays {
				if d == dayOfMonth {
					count++
					break
				}
			}
		}
	}
	return count
}

// intPtr int指针辅助函数
func intPtr(i int) *int {
	return &i
}
