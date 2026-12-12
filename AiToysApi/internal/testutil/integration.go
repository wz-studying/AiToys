// Package testutil 提供测试支撑基础设施。
package testutil

import (
	"bytes"
	"database/sql"
	"fmt"
	"net"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	"aitoys/aitoysapi/manage/database/migrate"

	_ "github.com/jackc/pgx/v5/stdlib"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// integrationPort 集成测试用 PostgreSQL 端口，避开开发库的 5432。
// 端口被残留实例占用时可换一个：set AITOYS_TEST_PG_PORT=55433
func integrationPort() int {
	if raw := os.Getenv("AITOYS_TEST_PG_PORT"); raw != "" {
		if port, err := strconv.Atoi(raw); err == nil && port > 0 {
			return port
		}
	}
	return 55432
}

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
		integrationPort(), integrationUser, integrationPass, integrationDB)

	if err := loadSchema(dsn); err != nil {
		return "", err
	}

	return dsn, nil
}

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
	// 以 postgresql.conf 判断是否初始化完成：initdb 中断会留下残缺目录
	initialized := fileExists(filepath.Join(dataDir, "postgresql.conf"))
	if !initialized && fileExists(filepath.Join(dataDir, "PG_VERSION")) {
		if err := os.RemoveAll(dataDir); err != nil {
			return fmt.Errorf("清理残缺数据目录失败: %w", err)
		}
	}
	if initialized {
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
	port := integrationPort()

	if portListening(port) {
		if dbReachable(port) {
			return nil
		}
		return fmt.Errorf(
			"端口 %d 被残留进程占用但数据库不可连；请结束占用进程或设置 AITOYS_TEST_PG_PORT 换端口", port)
	}

	// 先尝试停掉可能残留的同目录实例（限时，避免挂起）
	runWithTimeout(20*time.Second, filepath.Join(binDir, "pg_ctl"), "-D", dataDir, "stop")

	logFile := filepath.Join(os.TempDir(), "aitoys-pg-integration.log")
	// pg_ctl 在共享内存冲突时可能挂起，必须限时
	out, err := runWithTimeout(60*time.Second,
		filepath.Join(binDir, "pg_ctl"),
		"-D", dataDir,
		"-l", logFile,
		"-o", fmt.Sprintf("-p %d -c listen_addresses=127.0.0.1", port),
		"start",
	)
	if err != nil {
		return fmt.Errorf("启动 PostgreSQL 失败: %w\n%s\n日志: %s", err, out, readLogTail(logFile))
	}

	// 等待端口就绪
	deadline := time.Now().Add(30 * time.Second)
	for time.Now().Before(deadline) {
		if portListening(port) {
			return nil
		}
		time.Sleep(300 * time.Millisecond)
	}
	return fmt.Errorf("PostgreSQL 启动超时，日志: %s", readLogTail(logFile))
}

func dbReachable(port int) bool {
	dsn := fmt.Sprintf("host=127.0.0.1 port=%d user=%s password=%s dbname=postgres sslmode=disable connect_timeout=3",
		port, integrationUser, integrationPass)
	db, err := sql.Open("pgx", dsn)
	if err != nil {
		return false
	}
	defer db.Close()
	return db.Ping() == nil
}

// runWithTimeout 执行命令并限时，超时杀掉整个进程树。
func runWithTimeout(timeout time.Duration, name string, args ...string) ([]byte, error) {
	cmd := exec.Command(name, args...)
	var buf bytes.Buffer
	cmd.Stdout = &buf
	cmd.Stderr = &buf
	if err := cmd.Start(); err != nil {
		return nil, err
	}

	done := make(chan error, 1)
	go func() { done <- cmd.Wait() }()

	select {
	case err := <-done:
		return buf.Bytes(), err
	case <-time.After(timeout):
		_ = cmd.Process.Kill()
		select {
		case <-done:
		case <-time.After(5 * time.Second):
		}
		return buf.Bytes(), fmt.Errorf("命令超时（%s）: %s", timeout, name)
	}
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

// loadSchema 用 goose 迁移建库，与生产建库路径一致。
func loadSchema(dsn string) error {
	// 先删库重建，保证每次测试从空库迁移
	if err := dropDatabase(); err != nil {
		return err
	}
	if err := createDatabase(); err != nil {
		return err
	}

	sqlDB, err := sql.Open("pgx", dsn)
	if err != nil {
		return fmt.Errorf("连接测试库失败: %w", err)
	}
	defer sqlDB.Close()

	if err := migrate.Up(sqlDB); err != nil {
		return fmt.Errorf("迁移测试库失败: %w", err)
	}
	return nil
}

// adminDB 连接 postgres 维护库，用于建库/删库。
func adminDB() (*sql.DB, error) {
	adminDSN := fmt.Sprintf("host=127.0.0.1 port=%d user=%s password=%s dbname=postgres sslmode=disable connect_timeout=10",
		integrationPort(), integrationUser, integrationPass)
	admin, err := sql.Open("pgx", adminDSN)
	if err != nil {
		return nil, fmt.Errorf("连接 postgres 库失败: %w", err)
	}
	return admin, nil
}

// dropDatabase 删除测试库（若存在），以便从空库重新迁移。
func dropDatabase() error {
	admin, err := adminDB()
	if err != nil {
		return err
	}
	defer admin.Close()

	// WITH (FORCE) 断开残留连接（PostgreSQL 13+）
	if _, err := admin.Exec(fmt.Sprintf("DROP DATABASE IF EXISTS %s WITH (FORCE)", integrationDB)); err != nil {
		return fmt.Errorf("删除测试库失败: %w", err)
	}
	return nil
}

// createDatabase 创建空测试库。
func createDatabase() error {
	admin, err := adminDB()
	if err != nil {
		return err
	}
	defer admin.Close()

	if _, err := admin.Exec(fmt.Sprintf("CREATE DATABASE %s", integrationDB)); err != nil {
		return fmt.Errorf("创建测试库失败: %w", err)
	}
	return nil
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

func NewIntegrationDB() (*gorm.DB, error) {
	dsn, err := IntegrationDSN()
	if err != nil {
		return nil, err
	}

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
