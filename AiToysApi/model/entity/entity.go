package entity

import "database/sql/driver"

func init() {
	// 确保 JSONB 类型被注册
	var _ driver.Valuer = JSONB(nil)
}
