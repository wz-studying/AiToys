package config

import (
	"fmt"
	"os"
	"path/filepath"
	"sync"

	"gopkg.in/yaml.v3"
)

// ConfigManager 配置管理器（单例）
type ConfigManager struct {
	mu         sync.RWMutex
	configPath string
	AppConfig  *AppConfig
	DBConfig   *DBConfig
}

// AppConfig 应用配置
type AppConfig struct {
	Name string `yaml:"name"`
	Env  string `yaml:"env"`
	Port int    `yaml:"port"`
}

// DBConfig 数据库配置
type DBConfig struct {
	Host     string
	Port     int
	DBName   string
	User     string
	Password string
	PoolSize int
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
	// 默认使用当前目录下的 config 目录
	execPath, _ := os.Executable()
	dir := filepath.Dir(execPath)
	return filepath.Join(dir, "config", "dev.yml")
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

	return nil
}

// loadYAML 加载 YAML 配置文件
func (c *ConfigManager) loadYAML(path string) error {
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}

	var config struct {
		App      *AppConfig `yaml:"app"`
		Database *struct {
			Host     string `yaml:"host"`
			Port     int    `yaml:"port"`
			Name     string `yaml:"name"`
			User     string `yaml:"user"`
			Password string `yaml:"password"`
			PoolSize int    `yaml:"pool_size"`
		} `yaml:"database"`
	}

	if err := yaml.Unmarshal(data, &config); err != nil {
		return err
	}

	if config.App != nil {
		c.AppConfig = config.App
	}

	if config.Database != nil {
		c.DBConfig = &DBConfig{
			Host:     config.Database.Host,
			Port:     config.Database.Port,
			DBName:   config.Database.Name,
			User:     config.Database.User,
			Password: config.Database.Password,
			PoolSize: config.Database.PoolSize,
		}
	}

	return nil
}

// loadPostgresEnv 加载 PostgreSQL 环境变量配置
func (c *ConfigManager) loadPostgresEnv() error {
	envPath := c.getPostgresEnvPath()
	if _, err := os.Stat(envPath); os.IsNotExist(err) {
		// 如果 postgres.env 不存在，使用 YAML 配置
		return nil
	}

	data, err := os.ReadFile(envPath)
	if err != nil {
		return err
	}

	// 解析 .env 格式
	dbConfig := &DBConfig{}
	for _, line := range splitLines(string(data)) {
		line = trimSpace(line)
		if line == "" || startsWith(line, "#") {
			continue
		}

		key, value, found := splitFirst(line, "=")
		if !found {
			continue
		}

		switch key {
		case "POSTGRES_HOST":
			dbConfig.Host = value
		case "POSTGRES_PORT":
			dbConfig.Port = parseInt(value)
		case "POSTGRES_DB":
			dbConfig.DBName = value
		case "POSTGRES_USER":
			dbConfig.User = value
		case "POSTGRES_PASSWORD":
			dbConfig.Password = value
		}
	}

	// 合并配置（环境变量覆盖 YAML 配置）
	if dbConfig.Host != "" {
		c.DBConfig.Host = dbConfig.Host
	}
	if dbConfig.Port > 0 {
		c.DBConfig.Port = dbConfig.Port
	}
	if dbConfig.DBName != "" {
		c.DBConfig.DBName = dbConfig.DBName
	}
	if dbConfig.User != "" {
		c.DBConfig.User = dbConfig.User
	}
	if dbConfig.Password != "" {
		c.DBConfig.Password = dbConfig.Password
	}

	return nil
}

// getPostgresEnvPath 获取 postgres.env 文件路径
func (c *ConfigManager) getPostgresEnvPath() string {
	execPath, _ := os.Executable()
	dir := filepath.Dir(execPath)
	return filepath.Join(dir, "config", "postgres.env")
}

// GetDSN 获取数据库连接字符串
func (c *ConfigManager) GetDSN() string {
	c.mu.RLock()
	defer c.mu.RUnlock()

	return fmt.Sprintf(
		"host=%s port=%d dbname=%s user=%s password=%s sslmode=disable",
		c.DBConfig.Host,
		c.DBConfig.Port,
		c.DBConfig.DBName,
		c.DBConfig.User,
		c.DBConfig.Password,
	)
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
