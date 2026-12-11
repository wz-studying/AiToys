// Package migrations 内嵌数据库迁移脚本。
package migrations

import "embed"

// FS 迁移脚本（goose 格式，按文件名序号执行）。
//
//go:embed *.sql
var FS embed.FS
