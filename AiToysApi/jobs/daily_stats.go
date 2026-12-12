// Package jobs 存放进程内定时任务：统计汇总与数据保留清理。
package jobs

import (
	"context"
	"log"
	"time"

	"gorm.io/gorm"
)

// DailyStatsAggregator 每日把前一天的业务数据汇总进 child_daily_stats。
type DailyStatsAggregator struct {
	db       *gorm.DB
	interval time.Duration
}

// NewDailyStatsAggregator 创建汇总任务，interval 为检查间隔。
func NewDailyStatsAggregator(db *gorm.DB, interval time.Duration) *DailyStatsAggregator {
	return &DailyStatsAggregator{db: db, interval: interval}
}

func (a *DailyStatsAggregator) Run(ctx context.Context) {
	ticker := time.NewTicker(a.interval)
	defer ticker.Stop()

	a.aggregate(ctx)
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			a.aggregate(ctx)
		}
	}
}

// aggregate 调用 aggregate_daily_stats，函数按 (child_id, stat_date) 幂等更新。
func (a *DailyStatsAggregator) aggregate(ctx context.Context) {
	var rows int
	err := a.db.WithContext(ctx).
		Raw("SELECT aggregate_daily_stats(CURRENT_DATE - 1)").
		Scan(&rows).Error
	if err != nil {
		log.Printf("每日统计汇总失败: %v", err)
		return
	}
	log.Printf("每日统计汇总完成: %d 行", rows)
}
