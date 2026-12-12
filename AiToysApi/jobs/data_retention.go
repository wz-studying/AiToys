package jobs

import (
	"context"
	"errors"
	"fmt"
	"log"
	"sort"
	"time"

	"gorm.io/gorm"
)

type retentionTarget struct {
	timeColumn string
	sortOrder  int
}

var retentionTargets = map[string]retentionTarget{
	"chat_message":         {timeColumn: "created_at", sortOrder: 10},
	"chat_session":         {timeColumn: "created_at", sortOrder: 20},
	"child_posture_record": {timeColumn: "created_at", sortOrder: 10},
	"habit_record":         {timeColumn: "created_at", sortOrder: 10},
	"points_transaction":   {timeColumn: "created_at", sortOrder: 10},
	"device_bind_history":  {timeColumn: "created_at", sortOrder: 10},
}

// retentionPolicy 清理策略行，只取执行需要的字段。
type retentionPolicy struct {
	ID               int64
	TableName        string
	RetentionDays    int
	ArchiveEnabled   bool
	CleanBatchSize   int
	ArchiveTableName *string
}

// DataRetentionCleaner 按 data_retention_policy 配置清理过期数据。
type DataRetentionCleaner struct {
	db       *gorm.DB
	interval time.Duration
}

// NewDataRetentionCleaner 创建清理任务，interval 为检查间隔。
func NewDataRetentionCleaner(db *gorm.DB, interval time.Duration) *DataRetentionCleaner {
	return &DataRetentionCleaner{db: db, interval: interval}
}

// Run 立即清理一次，之后按间隔执行，ctx 取消即退出。
func (c *DataRetentionCleaner) Run(ctx context.Context) {
	ticker := time.NewTicker(c.interval)
	defer ticker.Stop()

	c.clean(ctx)
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			c.clean(ctx)
		}
	}
}

// clean 读取启用的策略，按子表优先顺序逐条执行。
func (c *DataRetentionCleaner) clean(ctx context.Context) {
	var policies []retentionPolicy
	err := c.db.WithContext(ctx).
		Raw(`SELECT id, table_name, retention_days, archive_enabled, clean_batch_size, archive_table_name
		     FROM data_retention_policy
		     WHERE deleted_at IS NULL AND status = 1 AND auto_clean_enabled = TRUE
		     ORDER BY id`).
		Scan(&policies).Error
	if err != nil {
		log.Printf("读取数据保留策略失败: %v", err)
		return
	}

	sort.SliceStable(policies, func(i, j int) bool {
		return retentionTargets[policies[i].TableName].sortOrder <
			retentionTargets[policies[j].TableName].sortOrder
	})

	for _, p := range policies {
		target, ok := retentionTargets[p.TableName]
		if !ok {
			log.Printf("数据保留策略跳过未登记的表: %s", p.TableName)
			continue
		}
		if p.RetentionDays <= 0 {
			log.Printf("数据保留策略天数非法: %s=%d", p.TableName, p.RetentionDays)
			continue
		}
		if err := c.cleanOne(ctx, p, target); err != nil {
			log.Printf("清理 %s 失败: %v", p.TableName, err)
		}
	}
}

func (c *DataRetentionCleaner) cleanOne(ctx context.Context, p retentionPolicy, target retentionTarget) error {
	archiveTable := ""
	if p.ArchiveEnabled {
		if p.ArchiveTableName == nil || *p.ArchiveTableName == "" {
			return errors.New("开启归档但未配置 archive_table_name")
		}
		archiveTable = *p.ArchiveTableName
	}

	cutoff := time.Now().AddDate(0, 0, -p.RetentionDays)
	batch := p.CleanBatchSize
	if batch <= 0 {
		batch = 1000
	}

	// 子查询固定主键集合，避免 DELETE 时条件漂移
	expiredIDs := fmt.Sprintf(
		`SELECT id FROM %s WHERE %s < ? ORDER BY id LIMIT ?`, p.TableName, target.timeColumn,
	)

	total := int64(0)
	for {
		if archiveTable != "" {
			err := c.db.WithContext(ctx).Exec(
				fmt.Sprintf(`INSERT INTO %s SELECT * FROM %s WHERE id IN (%s)`, archiveTable, p.TableName, expiredIDs),
				cutoff, batch,
			).Error
			if err != nil {
				return fmt.Errorf("归档失败: %w", err)
			}
		}

		res := c.db.WithContext(ctx).Exec(
			fmt.Sprintf(`DELETE FROM %s WHERE id IN (%s)`, p.TableName, expiredIDs),
			cutoff, batch,
		)
		if res.Error != nil {
			return res.Error
		}
		total += res.RowsAffected
		if res.RowsAffected < int64(batch) {
			break
		}
	}

	if total > 0 {
		if err := c.db.WithContext(ctx).
			Exec(`UPDATE data_retention_policy SET last_clean_at = ? WHERE id = ?`,
				time.Now().Format(time.RFC3339), p.ID).Error; err != nil {
			return err
		}
		log.Printf("数据清理 %s: 删除 %d 行", p.TableName, total)
	}
	return nil
}
