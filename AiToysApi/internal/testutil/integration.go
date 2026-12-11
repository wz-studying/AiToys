// Package testutil 提供测试支撑基础设施。
package testutil

import (
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync"
	"time"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// 集成测试用 PostgreSQL 的默认端口（避开开发库的 5432）。
const integrationPort = 55432

// integrationUser / integrationDB 为临时实例的固定凭据。
//
// 临时实例以 trust 认证启动，不需要密码，这里只是占位以拼出合法 DSN。
const (
	integrationUser = "postgres"
	integrationDB   = "aitoys"
	integrationPass = "postgres"
)

var (
	integrationOnce sync.Once
	integrationDSN  string
	integrationErr  error
)

// IntegrationDSN 返回集成测试用的 DSN。
//
// 首次调用时会自动准备一个临时 PostgreSQL 实例：
//  1. 优先使用环境变量 TEST_DATABASE_DSN（CI 场景，直接连已有库）
//  2. 否则在本地用 initdb/pg_ctl 起一个 trust 认证的临时实例（端口 55432）
//  3. 加载仓库根目录的 .schema.sql 建表
//
// 若本机没有 PostgreSQL 二进制，会返回错误 —— 此时集成测试应被跳过，
// 而不是让整个测试套件失败。
func IntegrationDSN() (string, error) {
	integrationOnce.Do(func() {
		integrationDSN, integrationErr = prepareIntegrationDB()
	})
	return integrationDSN, integrationErr
}

// prepareIntegrationDB 准备集成测试数据库。
func prepareIntegrationDB() (string, error) {
	// CI 场景：直接使用外部提供的 DSN
	if dsn := os.Getenv("TEST_DATABASE_DSN"); dsn != "" {
		return dsn, nil
	}

	binDir, err := findPostgresBin()
	if err != nil {
		return "", err
	}

	dataDir := filepath.Join(os.TempDir(), dataDirName)
	if err := ensureDataDir(binDir, dataDir); err != nil {
		return "", err
	}

	if err := startPostgres(binDir, dataDir); err != nil {
		return "", err
	}

	dsn := fmt.Sprintf("host=127.0.0.1 port=%d user=%s password=%s dbname=%s sslmode=disable connect_timeout=10",
		integrationPort, integrationUser, integrationPass, integrationDB)

	if err := loadSchema(dsn); err != nil {
		return "", err
	}

	return dsn, nil
}

// findPostgresBin 定位 PostgreSQL 可执行文件目录。
//
// 查找顺序：
//  1. 环境变量 POSTGRES_BIN
//  2. PATH 中的 initdb
//  3. Windows 常见安装位置
func findPostgresBin() (string, error) {
	exeName := "initdb"
	if runtime.GOOS == "windows" {
		exeName = "initdb.exe"
	}

	// 1. 环境变量指定
	if dir := os.Getenv("POSTGRES_BIN"); dir != "" {
		if fileExists(filepath.Join(dir, exeName)) {
			return dir, nil
		}
	}

	// 2. PATH
	if path, err := exec.LookPath(exeName); err == nil {
		return filepath.Dir(path), nil
	}

	// 3. Windows 常见安装位置
	if runtime.GOOS == "windows" {
		for _, base := range []string{`C:\Program Files\PostgreSQL`, `H:\PostgreSQL`, `D:\PostgreSQL`} {
			entries, err := os.ReadDir(base)
			if err != nil {
				continue
			}
			for _, e := range entries {
				if !e.IsDir() {
					continue
				}
				candidate := filepath.Join(base, e.Name(), "bin")
				if fileExists(filepath.Join(candidate, exeName)) {
					return candidate, nil
				}
			}
		}
	}

	return "", fmt.Errorf("未找到 PostgreSQL 可执行文件（initdb），请安装 PostgreSQL 或设置 POSTGRES_BIN 环境变量")
}

// dataDirName 临时实例的数据目录名（放在系统临时目录下）。
const dataDirName = "aitoys-pgdata-integration"

// ensureDataDir 确保数据目录已初始化（已初始化则直接复用）。
func ensureDataDir(binDir, dataDir string) error {
	// 已初始化则跳过
	if fileExists(filepath.Join(dataDir, "PG_VERSION")) {
		return nil
	}

	if err := os.MkdirAll(dataDir, 0o755); err != nil {
		return fmt.Errorf("创建数据目录失败: %w", err)
	}

	// trust 认证 —— 测试实例无需密码
	cmd := exec.Command(filepath.Join(binDir, "initdb"),
		"-D", dataDir,
		"-U", integrationUser,
		"--auth=trust",
		"--auth-local=trust",
		"--encoding=UTF8",
	)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("initdb 失败: %w\n%s", err, out)
	}
	return nil
}

// startPostgres 启动（或复用）临时实例。
func startPostgres(binDir, dataDir string) error {
	// 端口已被监听 —— 说明实例已在运行，直接复用
	if portListening(integrationPort) {
		return nil
	}

	// 先尝试停掉可能残留的同目录实例
	_ = exec.Command(filepath.Join(binDir, "pg_ctl"), "-D", dataDir, "stop").Run()

	logFile := filepath.Join(os.TempDir(), "aitoys-pg-integration.log")
	cmd := exec.Command(filepath.Join(binDir, "pg_ctl"),
		"-D", dataDir,
		"-l", logFile,
		"-o", fmt.Sprintf("-p %d -c listen_addresses=127.0.0.1", integrationPort),
		"start",
	)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("启动 PostgreSQL 失败: %w\n%s\n日志: %s", err, out, readLogTail(logFile))
	}

	// 等待端口就绪
	deadline := time.Now().Add(30 * time.Second)
	for time.Now().Before(deadline) {
		if portListening(integrationPort) {
			return nil
		}
		time.Sleep(300 * time.Millisecond)
	}
	return fmt.Errorf("PostgreSQL 启动超时，日志: %s", readLogTail(logFile))
}

// portListening 检查指定端口是否已被监听。
func portListening(port int) bool {
	addr := fmt.Sprintf("127.0.0.1:%d", port)
	conn, err := net.DialTimeout("tcp", addr, 500*time.Millisecond)
	if err != nil {
		return false
	}
	_ = conn.Close()
	return true
}

// readLogTail 读取日志末尾若干行，便于定位启动失败原因。
func readLogTail(path string) string {
	data, err := os.ReadFile(path)
	if err != nil {
		return "(无日志)"
	}
	lines := strings.Split(strings.TrimRight(string(data), "\n"), "\n")
	if len(lines) > 15 {
		lines = lines[len(lines)-15:]
	}
	return strings.Join(lines, "\n")
}

// loadSchema 加载仓库根目录的 .schema.sql。
func loadSchema(dsn string) error {
	schemaPath, err := findSchemaFile()
	if err != nil {
		return err
	}

	psql := findPsql(binDir())
	if psql == "" {
		return fmt.Errorf("未找到 psql 可执行文件")
	}

	// schema.sql 开头是 CREATE DATABASE aitoys; \c aitoys;
	// 若库已存在会报错并中断（ON_ERROR_STOP=1）。先删掉重建，保证 schema 是最新的。
	if err := dropDatabase(psql); err != nil {
		return err
	}

	// 用 psql 执行而不是 GORM（schema 含 psql 元命令 \c）
	cmd := exec.Command(psql,
		"-h", "127.0.0.1",
		"-p", fmt.Sprintf("%d", integrationPort),
		"-U", integrationUser,
		"-d", "postgres",
		"-v", "ON_ERROR_STOP=1",
		"-f", schemaPath,
	)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("加载 schema 失败: %w\n%s", err, out)
	}
	return nil
}

// dropDatabase 删除测试库（若存在），以便 schema 脚本能重建。
func dropDatabase(psql string) error {
	cmd := exec.Command(psql,
		"-h", "127.0.0.1",
		"-p", fmt.Sprintf("%d", integrationPort),
		"-U", integrationUser,
		"-d", "postgres",
		"-c", fmt.Sprintf("DROP DATABASE IF EXISTS %s", integrationDB),
	)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("删除测试库失败: %w\n%s", err, out)
	}
	return nil
}

// findSchemaFile 定位 .schema.sql。
func findSchemaFile() (string, error) {
	// 从当前目录向上查找
	dir, err := os.Getwd()
	if err != nil {
		return "", err
	}

	for i := 0; i < 5; i++ {
		candidate := filepath.Join(dir, ".schema.sql")
		if fileExists(candidate) {
			return candidate, nil
		}
		parent := filepath.Dir(dir)
		if parent == dir {
			break
		}
		dir = parent
	}
	return "", fmt.Errorf("未找到 .schema.sql")
}

// binDir 缓存二进制目录。
var binDirCache string

// binDir 返回 PostgreSQL 二进制目录（找不到时返回空串）。
func binDir() string {
	if binDirCache != "" {
		return binDirCache
	}
	dir, err := findPostgresBin()
	if err != nil {
		return ""
	}
	binDirCache = dir
	return dir
}

// findPsql 在 binDir 中查找 psql。
func findPsql(binDir string) string {
	name := "psql"
	if runtime.GOOS == "windows" {
		name = "psql.exe"
	}
	if binDir == "" {
		return ""
	}
	candidate := filepath.Join(binDir, name)
	if fileExists(candidate) {
		return candidate
	}
	return ""
}

// fileExists 判断文件是否存在。
func fileExists(path string) bool {
	info, err := os.Stat(path)
	return err == nil && !info.IsDir()
}

// NewIntegrationDB 打开集成测试数据库连接。
//
// 若无法准备集成测试环境，返回 nil 与错误，调用方应据此跳过测试。
func NewIntegrationDB() (*gorm.DB, error) {
	dsn, err := IntegrationDSN()
	if err != nil {
		return nil, err
	}

	// 加连接超时：数据库不可用时快速失败，而不是挂死到 go test 的 10 分钟上限。
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		return nil, fmt.Errorf("连接测试库失败: %w", err)
	}

	// 主动 Ping 一次，验证连接真正可用（gorm.Open 是惰性连接）
	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("获取数据库连接失败: %w", err)
	}
	if err := sqlDB.Ping(); err != nil {
		return nil, fmt.Errorf("测试库不可达: %w", err)
	}

	return db, nil
}
