package postgres

import (
	"fmt"
	"log"
	"sync"
	"time"

	"aitoys/aitoysapi/manage/config"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// PostgresManager PostgreSQL 数据库管理器（单例）
type PostgresManager struct {
	mu  sync.RWMutex
	db  *gorm.DB
	dsn string
}

// 全局数据库管理器实例
var (
	pgOnce          sync.Once
	postgresManager *PostgresManager
)

// GetPostgresManager 获取 PostgreSQL 数据库管理器单例
func GetPostgresManager() *PostgresManager {
	pgOnce.Do(func() {
		postgresManager = &PostgresManager{}
	})
	return postgresManager
}

// GetDSN 获取数据库连接字符串
func (pm *PostgresManager) GetDSN() string {
	pm.mu.RLock()
	defer pm.mu.RUnlock()
	return pm.dsn
}

// SetDSN 设置数据库连接字符串
func (pm *PostgresManager) SetDSN(dsn string) {
	pm.mu.Lock()
	defer pm.mu.Unlock()
	pm.dsn = dsn
}

// EnsureDatabase 确保配置中的数据库存在，缺失时自动创建。
// 连接 postgres 维护库执行，不依赖目标库已存在。
func (pm *PostgresManager) EnsureDatabase() error {
	configMgr := config.GetConfigManager()
	if err := configMgr.Load(); err != nil {
		return fmt.Errorf("加载配置失败: %w", err)
	}

	dbName := configMgr.DBConfig.DBName
	if !validIdentifier(dbName) {
		return fmt.Errorf("数据库名非法: %q", dbName)
	}

	adminDSN := configMgr.GetDSNWithDB("postgres")
	admin, err := gorm.Open(postgres.Open(adminDSN), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Warn),
	})
	if err != nil {
		return fmt.Errorf("连接维护库失败: %w", err)
	}
	sqlDB, err := admin.DB()
	if err != nil {
		return fmt.Errorf("获取维护库连接失败: %w", err)
	}
	defer sqlDB.Close()

	var exists bool
	if err := admin.Raw(`SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = ?)`, dbName).
		Scan(&exists).Error; err != nil {
		return fmt.Errorf("查询数据库是否存在失败: %w", err)
	}
	if exists {
		return nil
	}

	// 标识符已校验，只能拼进 SQL，不能作为参数
	if err := admin.Exec(fmt.Sprintf(`CREATE DATABASE %q`, dbName)).Error; err != nil {
		return fmt.Errorf("创建数据库 %s 失败: %w", dbName, err)
	}
	log.Printf("已创建数据库: %s", dbName)
	return nil
}

// validIdentifier 数据库名只允许字母、数字、下划线。
func validIdentifier(name string) bool {
	if name == "" {
		return false
	}
	for _, r := range name {
		if !(r == '_' || r >= '0' && r <= '9' || r >= 'a' && r <= 'z' || r >= 'A' && r <= 'Z') {
			return false
		}
	}
	return true
}

// Init 初始化数据库连接
func (pm *PostgresManager) Init() error {
	// 先确保配置已加载
	configMgr := config.GetConfigManager()
	if err := configMgr.Load(); err != nil {
		return fmt.Errorf("加载配置失败: %w", err)
	}

	// 目标库可能还不存在（首次部署 / 重建），先确保存在
	if err := pm.EnsureDatabase(); err != nil {
		return err
	}

	// 从配置管理器获取 DSN
	dsn := configMgr.GetDSN()
	pm.SetDSN(dsn)

	return pm.connect()
}

// InitWithDSN 使用指定 DSN 初始化数据库连接
func (pm *PostgresManager) InitWithDSN(dsn string) error {
	pm.SetDSN(dsn)
	return pm.connect()
}

// connect 建立数据库连接
func (pm *PostgresManager) connect() error {
	pm.mu.Lock()
	defer pm.mu.Unlock()

	poolSize, maxOverflow := config.GetConfigManager().PoolConfig()

	gormLogger := logger.Default.LogMode(logger.Info)
	if config.GetConfigManager().IsProduction() {
		gormLogger = logger.Default.LogMode(logger.Warn)
	}

	db, err := gorm.Open(postgres.Open(pm.dsn), &gorm.Config{
		Logger: gormLogger,
	})
	if err != nil {
		return fmt.Errorf("连接数据库失败: %w", err)
	}

	// 获取底层 sql.DB
	sqlDB, err := db.DB()
	if err != nil {
		return fmt.Errorf("获取数据库连接失败: %w", err)
	}

	// 配置连接池：最大连接数 = pool_size + max_overflow
	sqlDB.SetMaxIdleConns(poolSize)
	sqlDB.SetMaxOpenConns(poolSize + maxOverflow)
	sqlDB.SetConnMaxLifetime(time.Duration(config.GetConfigManager().DBConfig.ConnMaxLifetimeSeconds) * time.Second)

	pm.db = db
	log.Println("数据库连接成功")
	return nil
}

// GetDB 获取数据库实例
func (pm *PostgresManager) GetDB() *gorm.DB {
	pm.mu.RLock()
	defer pm.mu.RUnlock()
	return pm.db
}

// Close 关闭数据库连接
func (pm *PostgresManager) Close() error {
	pm.mu.Lock()
	defer pm.mu.Unlock()

	if pm.db != nil {
		sqlDB, err := pm.db.DB()
		if err != nil {
			return err
		}
		return sqlDB.Close()
	}
	return nil
}

// Ping 检查数据库连接
func (pm *PostgresManager) Ping() error {
	pm.mu.RLock()
	defer pm.mu.RUnlock()

	if pm.db == nil {
		return fmt.Errorf("数据库未初始化")
	}

	sqlDB, err := pm.db.DB()
	if err != nil {
		return err
	}
	return sqlDB.Ping()
}

// Transaction 执行事务
func (pm *PostgresManager) Transaction(fn func(tx *gorm.DB) error) error {
	return pm.db.Transaction(fn)
}
