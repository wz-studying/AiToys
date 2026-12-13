package config

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"

	"gopkg.in/yaml.v3"
)

// ConfigManager 配置管理器（单例）
type ConfigManager struct {
	mu          sync.RWMutex
	configPath  string
	AppConfig   *AppConfig
	DBConfig    *DBConfig
	RedisConfig *RedisConfig
}

// AppConfig 应用配置
type AppConfig struct {
	Name string `yaml:"name"`
	Env  string `yaml:"env"`
	Port int    `yaml:"port"`
}

// DBConfig 数据库配置
type DBConfig struct {
	Host        string
	Port        int
	DBName      string
	User        string
	Password    string
	PoolSize    int
	MaxOverflow int
}

// RedisConfig Redis 配置
type RedisConfig struct {
	Host     string
	Port     int
	Password string
	DB       int
	PoolSize int
}

// Addr 返回 host:port。
func (c *RedisConfig) Addr() string {
	if c == nil {
		return ""
	}
	return fmt.Sprintf("%s:%d", c.Host, c.Port)
}

var (
	configOnce    sync.Once
	configManager *ConfigManager
)

// GetConfigManager 获取配置管理器单例
func GetConfigManager() *ConfigManager {
	configOnce.Do(func() {
		configManager = &ConfigManager{
			configPath: getConfigPath(),
		}
	})
	return configManager
}

// getConfigPath 获取配置文件路径
func getConfigPath() string {
	// 优先从环境变量读取配置路径
	if envPath := os.Getenv("CONFIG_PATH"); envPath != "" {
		return envPath
	}
	// 其次按 APP_ENV 选择 config/<env>.yml
	env := os.Getenv("APP_ENV")
	if env == "" {
		env = "dev"
	}
	dir, err := os.Getwd()
	if err != nil {
		execPath, _ := os.Executable()
		dir = filepath.Dir(execPath)
	}
	return filepath.Join(dir, "config", env+".yml")
}

// Load 加载配置文件
func (c *ConfigManager) Load() error {
	c.mu.Lock()
	defer c.mu.Unlock()

	// 加载 YAML 配置
	yamlPath := c.configPath
	if err := c.loadYAML(yamlPath); err != nil {
		return fmt.Errorf("加载YAML配置失败: %w", err)
	}

	// 加载 PostgreSQL 环境变量配置（优先级更高）
	if err := c.loadPostgresEnv(); err != nil {
		return fmt.Errorf("加载PostgreSQL配置失败: %w", err)
	}

	// 连接池大小必须配置，缺失直接报错
	if c.DBConfig.PoolSize <= 0 {
		return fmt.Errorf("数据库配置缺少 pool_size（config/%s.yml）", os.Getenv("APP_ENV"))
	}

	// Redis 是必需组件，地址缺失直接报错
	if c.RedisConfig == nil || c.RedisConfig.Host == "" || c.RedisConfig.Port == 0 {
		return fmt.Errorf("Redis 配置缺失（config/%s.yml 的 redis.host/port）", os.Getenv("APP_ENV"))
	}

	return nil
}

// loadYAML 加载 YAML 配置文件
func (c *ConfigManager) loadYAML(path string) error {
	if _, err := os.Stat(path); os.IsNotExist(err) {
		return fmt.Errorf("配置文件不存在: %s", path)
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}

	var config struct {
		App      *AppConfig `yaml:"app"`
		Database *struct {
			Host        string `yaml:"host"`
			Port        int    `yaml:"port"`
			Name        string `yaml:"name"`
			User        string `yaml:"user"`
			Password    string `yaml:"password"`
			PoolSize    int    `yaml:"pool_size"`
			MaxOverflow int    `yaml:"max_overflow"`
		} `yaml:"database"`
		Redis *struct {
			Host     string `yaml:"host"`
			Port     int    `yaml:"port"`
			Password string `yaml:"password"`
			DB       int    `yaml:"db"`
			PoolSize int    `yaml:"pool_size"`
		} `yaml:"redis"`
	}

	if err := yaml.Unmarshal(data, &config); err != nil {
		return err
	}

	if config.App != nil {
		c.AppConfig = config.App
	}

	if config.Database != nil {
		c.DBConfig = &DBConfig{
			Host:        config.Database.Host,
			Port:        config.Database.Port,
			DBName:      config.Database.Name,
			User:        config.Database.User,
			Password:    config.Database.Password,
			PoolSize:    config.Database.PoolSize,
			MaxOverflow: config.Database.MaxOverflow,
		}
	}

	if config.Redis != nil {
		c.RedisConfig = &RedisConfig{
			Host:     config.Redis.Host,
			Port:     config.Redis.Port,
			Password: config.Redis.Password,
			DB:       config.Redis.DB,
			PoolSize: config.Redis.PoolSize,
		}
	}

	return nil
}

// loadPostgresEnv 加载环境变量文件配置（覆盖 YAML 中对应的敏感项）
func (c *ConfigManager) loadPostgresEnv() error {
	envPath := c.getPostgresEnvPath()
	if _, err := os.Stat(envPath); os.IsNotExist(err) {
		return fmt.Errorf("环境变量文件不存在: %s (请参考 %s 手动创建)", envPath, filepath.Join(filepath.Dir(envPath), "postgres.env.example"))
	}

	data, err := os.ReadFile(envPath)
	if err != nil {
		return err
	}

	if c.DBConfig == nil {
		c.DBConfig = &DBConfig{}
	}

	// 解析 .env 格式（通用 KEY=VALUE）
	env := parseEnvFile(string(data))

	// 合并配置（env 覆盖 YAML）
	if v, ok := env["POSTGRES_HOST"]; ok && v != "" {
		c.DBConfig.Host = v
	}
	if v, ok := env["POSTGRES_PORT"]; ok && parseInt(v) > 0 {
		c.DBConfig.Port = parseInt(v)
	}
	if v, ok := env["POSTGRES_DB"]; ok && v != "" {
		c.DBConfig.DBName = v
	}
	if v, ok := env["POSTGRES_USER"]; ok && v != "" {
		c.DBConfig.User = v
	}
	if v, ok := env["POSTGRES_PASSWORD"]; ok && v != "" {
		c.DBConfig.Password = v
	}

	missing := make([]string, 0, 5)
	if c.DBConfig.Host == "" {
		missing = append(missing, "POSTGRES_HOST")
	}
	if c.DBConfig.Port == 0 {
		missing = append(missing, "POSTGRES_PORT")
	}
	if c.DBConfig.DBName == "" {
		missing = append(missing, "POSTGRES_DB")
	}
	if c.DBConfig.User == "" {
		missing = append(missing, "POSTGRES_USER")
	}
	if c.DBConfig.Password == "" {
		missing = append(missing, "POSTGRES_PASSWORD")
	}
	if len(missing) > 0 {
		return fmt.Errorf("环境变量文件 %s 缺少必填项: %s", envPath, strings.Join(missing, ", "))
	}

	return nil
}

// parseEnvFile 解析 .env 格式内容为 key-value 映射
func parseEnvFile(content string) map[string]string {
	result := make(map[string]string)
	for _, line := range splitLines(content) {
		line = trimSpace(line)
		if line == "" || startsWith(line, "#") {
			continue
		}
		// 支持 export KEY=VALUE 写法
		if startsWith(line, "export ") {
			line = trimSpace(line[len("export "):])
		}
		key, value, found := splitFirst(line, "=")
		if !found {
			continue
		}
		key = trimSpace(key)
		value = trimSpace(value)
		// 去掉包裹的引号
		if len(value) >= 2 &&
			((value[0] == '"' && value[len(value)-1] == '"') ||
				(value[0] == '\'' && value[len(value)-1] == '\'')) {
			value = value[1 : len(value)-1]
		}
		if key != "" {
			result[key] = value
		}
	}
	return result
}

// getPostgresEnvPath 获取 postgres.env 文件路径
func (c *ConfigManager) getPostgresEnvPath() string {
	// 优先从环境变量读取 env 文件路径
	if envPath := os.Getenv("ENV_FILE"); envPath != "" {
		return envPath
	}
	// 与 YAML 配置同目录，便于热读取
	return filepath.Join(filepath.Dir(c.configPath), "postgres.env")
}

// GetDSN 获取数据库连接字符串
func (c *ConfigManager) GetDSN() string {
	c.mu.RLock()
	dbName := ""
	if c.DBConfig != nil {
		dbName = c.DBConfig.DBName
	}
	c.mu.RUnlock()

	if dbName == "" {
		return ""
	}
	return c.GetDSNWithDB(dbName)
}

func (c *ConfigManager) GetDSNWithDB(dbName string) string {
	c.mu.RLock()
	defer c.mu.RUnlock()

	return fmt.Sprintf(
		"host=%s port=%d dbname=%s user=%s password=%s sslmode=disable",
		c.DBConfig.Host,
		c.DBConfig.Port,
		dbName,
		c.DBConfig.User,
		c.DBConfig.Password,
	)
}

// PoolConfig 返回连接池配置（空闲连接数、可超出连接数）。
func (c *ConfigManager) PoolConfig() (poolSize, maxOverflow int) {
	c.mu.RLock()
	defer c.mu.RUnlock()
	if c.DBConfig == nil {
		return 0, 0
	}
	return c.DBConfig.PoolSize, c.DBConfig.MaxOverflow
} // IsProduction 判断当前是否生产环境（按配置 app.env）。
func (c *ConfigManager) IsProduction() bool {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.AppConfig != nil && c.AppConfig.Env == "prod"
}

// 辅助函数

func splitLines(s string) []string {
	var lines []string
	start := 0
	for i := 0; i < len(s); i++ {
		if s[i] == '\n' || s[i] == '\r' {
			if start < i {
				lines = append(lines, s[start:i])
			}
			if s[i] == '\r' && i+1 < len(s) && s[i+1] == '\n' {
				i++
			}
			start = i + 1
		}
	}
	if start < len(s) {
		lines = append(lines, s[start:])
	}
	return lines
}

func trimSpace(s string) string {
	start, end := 0, len(s)
	for start < end && (s[start] == ' ' || s[start] == '\t') {
		start++
	}
	for end > start && (s[end-1] == ' ' || s[end-1] == '\t') {
		end--
	}
	return s[start:end]
}

func startsWith(s, prefix string) bool {
	return len(s) >= len(prefix) && s[:len(prefix)] == prefix
}

func splitFirst(s, sep string) (string, string, bool) {
	for i := 0; i <= len(s)-len(sep); i++ {
		if s[i:i+len(sep)] == sep {
			return s[:i], s[i+len(sep):], true
		}
	}
	return "", "", false
}

func parseInt(s string) int {
	var n int
	for _, c := range s {
		if c < '0' || c > '9' {
			continue
		}
		n = n*10 + int(c-'0')
	}
	return n
}
