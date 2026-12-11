// Package migrate 基于 goose 执行内嵌的数据库迁移。
package migrate

import (
	"context"
	"database/sql"
	"fmt"

	"aitoys/aitoysapi/migrations"

	"github.com/pressly/goose/v3"
)

// Up 按序号执行未应用的迁移。
func Up(db *sql.DB) error {
	provider, err := newProvider(db)
	if err != nil {
		return err
	}
	results, err := provider.Up(context.Background())
	if err != nil {
		return fmt.Errorf("执行迁移失败: %w", err)
	}
	for _, r := range results {
		if r.Error != nil {
			return fmt.Errorf("迁移 %d 失败: %w", r.Source.Version, r.Error)
		}
	}
	return nil
}

// Down 回滚最近一次迁移。
func Down(db *sql.DB) error {
	provider, err := newProvider(db)
	if err != nil {
		return err
	}
	if _, err := provider.Down(context.Background()); err != nil {
		return fmt.Errorf("回滚迁移失败: %w", err)
	}
	return nil
}

// Status 返回每个迁移的应用状态。
func Status(db *sql.DB) ([]*goose.MigrationStatus, error) {
	provider, err := newProvider(db)
	if err != nil {
		return nil, err
	}
	statuses, err := provider.Status(context.Background())
	if err != nil {
		return nil, fmt.Errorf("读取迁移状态失败: %w", err)
	}
	return statuses, nil
}

// Version 返回当前数据库已应用的迁移版本。
func Version(db *sql.DB) (int64, error) {
	provider, err := newProvider(db)
	if err != nil {
		return 0, err
	}
	return provider.GetDBVersion(context.Background())
}

func newProvider(db *sql.DB) (*goose.Provider, error) {
	provider, err := goose.NewProvider(goose.DialectPostgres, db, migrations.FS,
		goose.WithVerbose(false))
	if err != nil {
		return nil, fmt.Errorf("初始化迁移失败: %w", err)
	}
	return provider, nil
}
