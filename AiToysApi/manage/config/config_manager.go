package config

import (
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"

	"gopkg.in/yaml.v3"
)

// ConfigManager 配置管理器（单例）
type ConfigManager struct {
	mu           sync.RWMutex
	configPath   string
	AppConfig    *AppConfig
	DBConfig     *DBConfig
	RedisConfig  *RedisConfig
	JWTConfig    *JWTConfig
	ServerConfig *ServerConfig
	LimitsConfig *LimitsConfig
}

// AppConfig 应用配置
type AppConfig struct {
	Name string `yaml:"name"`
	Env  string `yaml:"env"`
	Port int    `yaml:"port"`
}

// DBConfig 数据库配置
type DBConfig struct {
	Host                   string
	Port                   int
	DBName                 string
	User                   string
	Password               string
	PoolSize               int
	MaxOverflow            int
	ConnMaxLifetimeSeconds int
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

type JWTConfig struct {
	Secret            string
	AccessTTLSeconds  int
	RefreshTTLSeconds int
}

// ServerConfig HTTP 与后台任务的时间参数（秒）。
type ServerConfig struct {
	// HTTP 服务
	ReadTimeoutSeconds     int `yaml:"read_timeout_seconds"`
	WriteTimeoutSeconds    int `yaml:"write_timeout_seconds"`
	IdleTimeoutSeconds     int `yaml:"idle_timeout_seconds"`
	ShutdownTimeoutSeconds int `yaml:"shutdown_timeout_seconds"`
	// 后台任务
	StatsAggregateIntervalSeconds  int `yaml:"stats_aggregate_interval_seconds"`
	RetentionCleanIntervalSeconds  int `yaml:"retention_clean_interval_seconds"`
	RevocationCleanIntervalSeconds int `yaml:"revocation_clean_interval_seconds"`
	// 限流
	RateLimitRPS   float64 `yaml:"rate_limit_rps"`
	RateLimitBurst int     `yaml:"rate_limit_burst"`
	// Redis 限流单次查询超时（毫秒）
	RateLimitRedisTimeoutMs int `yaml:"rate_limit_redis_timeout_ms"`
	// CORS 预检缓存（秒）
	CorsMaxAgeSeconds int `yaml:"cors_max_age_seconds"`
}

// LimitsConfig 业务上限与默认值（分页、WebSocket、缓存、登录锁定等）。
type LimitsConfig struct {
	// 分页
	DefaultPageSize int `yaml:"default_page_size"`
	MaxPageSize     int `yaml:"max_page_size"`
	// 列表请求体的默认与上限（上限大于 MaxPageSize）
	ListMaxPageSize int `yaml:"list_max_page_size"`
	// WebSocket
	WSReadTimeoutSeconds  int `yaml:"ws_read_timeout_seconds"`
	WSWriteTimeoutSeconds int `yaml:"ws_write_timeout_seconds"`
	WSMaxMsgSize          int `yaml:"ws_max_msg_size"`
	WSPollWaitSeconds     int `yaml:"ws_poll_wait_seconds"`
	WSHeartbeatSeconds    int `yaml:"ws_heartbeat_seconds"`
	// Hub
	PollEventLimit int `yaml:"poll_event_limit"`
	SendBufferSize int `yaml:"send_buffer_size"`
	PollTTLSeconds int `yaml:"poll_ttl_seconds"`
	PollRetryMs    int `yaml:"poll_retry_ms"`
	// 周报缓存
	WeeklyStatsTTLSeconds     int `yaml:"weekly_stats_ttl_seconds"`
	WeeklyStatsCacheMax       int `yaml:"weekly_stats_cache_max"`
	WeeklyStatsRedisTimeoutMs int `yaml:"weekly_stats_redis_timeout_ms"`
	// 登录锁定
	MaxLoginAttempts int `yaml:"max_login_attempts"`
	LoginLockMinutes int `yaml:"login_lock_minutes"`
	// AI 对话上下文条数
	ChatHistoryLimit int `yaml:"chat_history_limit"`
	// 语音文件上传上限（字节）
	VoiceSampleMaxBytes int64 `yaml:"voice_sample_max_bytes"`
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

	// 先加载 .env：敏感值注入环境变量，供 YAML 的 ${VAR} 占位符展开
	if err := c.loadDotEnv(); err != nil {
		return fmt.Errorf("加载环境变量失败: %w", err)
	}

	// 加载 YAML 配置（非敏感部分）
	yamlPath := c.configPath
	if err := c.loadYAML(yamlPath); err != nil {
		return fmt.Errorf("加载YAML配置失败: %w", err)
	}

	// 连接池大小必须配置，缺失直接报错
	if c.DBConfig.PoolSize <= 0 {
		return fmt.Errorf("数据库配置缺少 pool_size（config/%s.yml）", os.Getenv("APP_ENV"))
	}
	if c.DBConfig.ConnMaxLifetimeSeconds <= 0 {
		return fmt.Errorf("数据库配置缺少 conn_max_lifetime_seconds（config/%s.yml）", os.Getenv("APP_ENV"))
	}

	// Redis 是必需组件，地址缺失直接报错
	if c.RedisConfig == nil || c.RedisConfig.Host == "" || c.RedisConfig.Port == 0 {
		return fmt.Errorf("Redis 配置缺失（config/%s.yml 的 redis.host/port）", os.Getenv("APP_ENV"))
	}

	// JWT 密钥缺失或过短直接拒绝启动
	if c.JWTConfig == nil || len(c.JWTConfig.Secret) < MinJWTSecretLen {
		return fmt.Errorf("JWT_SECRET 未配置或长度不足 %d 位（config/.env）", MinJWTSecretLen)
	}

	// 服务与业务上限必须完整配置，缺项直接报错
	if err := c.validateServer(); err != nil {
		return err
	}
	if err := c.validateLimits(); err != nil {
		return err
	}

	return nil
}

// validateServer 校验 server 段必填项。
func (c *ConfigManager) validateServer() error {
	s := c.ServerConfig
	if s == nil {
		return fmt.Errorf("server 配置缺失（config/%s.yml）", os.Getenv("APP_ENV"))
	}
	missing := make([]string, 0)
	check := func(name string, v int) {
		if v <= 0 {
			missing = append(missing, name)
		}
	}
	check("read_timeout_seconds", s.ReadTimeoutSeconds)
	check("write_timeout_seconds", s.WriteTimeoutSeconds)
	check("idle_timeout_seconds", s.IdleTimeoutSeconds)
	check("shutdown_timeout_seconds", s.ShutdownTimeoutSeconds)
	check("stats_aggregate_interval_seconds", s.StatsAggregateIntervalSeconds)
	check("retention_clean_interval_seconds", s.RetentionCleanIntervalSeconds)
	check("revocation_clean_interval_seconds", s.RevocationCleanIntervalSeconds)
	check("rate_limit_burst", s.RateLimitBurst)
	check("rate_limit_redis_timeout_ms", s.RateLimitRedisTimeoutMs)
	check("cors_max_age_seconds", s.CorsMaxAgeSeconds)
	if s.RateLimitRPS <= 0 {
		missing = append(missing, "rate_limit_rps")
	}
	if len(missing) > 0 {
		return fmt.Errorf("server 配置缺少或非法: %s（config/%s.yml）", strings.Join(missing, ", "), os.Getenv("APP_ENV"))
	}
	return nil
}

// validateLimits 校验 limits 段必填项。
func (c *ConfigManager) validateLimits() error {
	l := c.LimitsConfig
	if l == nil {
		return fmt.Errorf("limits 配置缺失（config/%s.yml）", os.Getenv("APP_ENV"))
	}
	missing := make([]string, 0)
	check := func(name string, v int) {
		if v <= 0 {
			missing = append(missing, name)
		}
	}
	check("default_page_size", l.DefaultPageSize)
	check("max_page_size", l.MaxPageSize)
	check("list_max_page_size", l.ListMaxPageSize)
	check("ws_read_timeout_seconds", l.WSReadTimeoutSeconds)
	check("ws_write_timeout_seconds", l.WSWriteTimeoutSeconds)
	check("ws_max_msg_size", l.WSMaxMsgSize)
	check("ws_poll_wait_seconds", l.WSPollWaitSeconds)
	check("ws_heartbeat_seconds", l.WSHeartbeatSeconds)
	check("poll_event_limit", l.PollEventLimit)
	check("send_buffer_size", l.SendBufferSize)
	check("poll_ttl_seconds", l.PollTTLSeconds)
	check("poll_retry_ms", l.PollRetryMs)
	check("weekly_stats_ttl_seconds", l.WeeklyStatsTTLSeconds)
	check("weekly_stats_cache_max", l.WeeklyStatsCacheMax)
	check("weekly_stats_redis_timeout_ms", l.WeeklyStatsRedisTimeoutMs)
	check("max_login_attempts", l.MaxLoginAttempts)
	check("login_lock_minutes", l.LoginLockMinutes)
	check("chat_history_limit", l.ChatHistoryLimit)
	if l.VoiceSampleMaxBytes <= 0 {
		missing = append(missing, "voice_sample_max_bytes")
	}
	if l.MaxPageSize < l.DefaultPageSize {
		missing = append(missing, "max_page_size(须 >= default_page_size)")
	}
	if len(missing) > 0 {
		return fmt.Errorf("limits 配置缺少或非法: %s（config/%s.yml）", strings.Join(missing, ", "), os.Getenv("APP_ENV"))
	}
	return nil
}

// MinJWTSecretLen HMAC-SHA256 签名密钥的最小长度。
const MinJWTSecretLen = 32

// loadYAML 加载 YAML 配置文件
func (c *ConfigManager) loadYAML(path string) error {
	if _, err := os.Stat(path); os.IsNotExist(err) {
		return fmt.Errorf("配置文件不存在: %s", path)
	}
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}

	// 展开 ${VAR} / ${VAR:-default} 占位符，敏感值来自 .env
	data = []byte(expandEnvValue(string(data)))

	var config struct {
		App      *AppConfig `yaml:"app"`
		Database *struct {
			Host                   string `yaml:"host"`
			Port                   int    `yaml:"port"`
			Name                   string `yaml:"name"`
			User                   string `yaml:"user"`
			Password               string `yaml:"password"`
			PoolSize               int    `yaml:"pool_size"`
			MaxOverflow            int    `yaml:"max_overflow"`
			ConnMaxLifetimeSeconds int    `yaml:"conn_max_lifetime_seconds"`
		} `yaml:"database"`
		Redis *struct {
			Host     string `yaml:"host"`
			Port     int    `yaml:"port"`
			Password string `yaml:"password"`
			DB       int    `yaml:"db"`
			PoolSize int    `yaml:"pool_size"`
		} `yaml:"redis"`
		JWT *struct {
			Secret            string `yaml:"secret"`
			AccessTTLSeconds  int    `yaml:"access_ttl_seconds"`
			RefreshTTLSeconds int    `yaml:"refresh_ttl_seconds"`
		} `yaml:"jwt"`
		Server *ServerConfig `yaml:"server"`
		Limits *LimitsConfig `yaml:"limits"`
	}

	if err := yaml.Unmarshal(data, &config); err != nil {
		return err
	}

	if config.App != nil {
		c.AppConfig = config.App
	}

	if config.Database != nil {
		c.DBConfig = &DBConfig{
			Host:                   config.Database.Host,
			Port:                   config.Database.Port,
			DBName:                 config.Database.Name,
			User:                   config.Database.User,
			Password:               config.Database.Password,
			PoolSize:               config.Database.PoolSize,
			MaxOverflow:            config.Database.MaxOverflow,
			ConnMaxLifetimeSeconds: config.Database.ConnMaxLifetimeSeconds,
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

	if config.JWT != nil {
		c.JWTConfig = &JWTConfig{
			Secret:            config.JWT.Secret,
			AccessTTLSeconds:  config.JWT.AccessTTLSeconds,
			RefreshTTLSeconds: config.JWT.RefreshTTLSeconds,
		}
	}

	c.ServerConfig = config.Server
	c.LimitsConfig = config.Limits

	return nil
}

// loadDotEnv 加载 config/.env（或 .env.production），把键值注入进程环境。
// 已存在的环境变量优先，便于部署时用真实环境变量覆盖文件。
func (c *ConfigManager) loadDotEnv() error {
	envPath := c.getDotEnvPath()
	if _, err := os.Stat(envPath); os.IsNotExist(err) {
		return fmt.Errorf("环境变量文件不存在: %s (请参考 %s 手动创建)", envPath, filepath.Join(filepath.Dir(envPath), ".env.example"))
	}

	data, err := os.ReadFile(envPath)
	if err != nil {
		return err
	}

	for key, value := range parseEnvFile(string(data)) {
		if _, exists := os.LookupEnv(key); exists {
			continue
		}
		if err := os.Setenv(key, value); err != nil {
			return err
		}
	}
	return nil
}

// getDotEnvPath 获取 .env 文件路径：ENV_FILE 优先，其次按 APP_ENV 选择。
func (c *ConfigManager) getDotEnvPath() string {
	if envPath := os.Getenv("ENV_FILE"); envPath != "" {
		return envPath
	}
	dir := filepath.Dir(c.configPath)
	if strings.ToLower(os.Getenv("APP_ENV")) == "prod" {
		return filepath.Join(dir, ".env.production")
	}
	return filepath.Join(dir, ".env")
}

// expandEnvValue 展开 ${VAR} 与 ${VAR:-default} 占位符。
// 变量未设置时展开为默认值，无默认值则展开为空。
func expandEnvValue(value string) string {
	re := regexp.MustCompile(`\$\{([^}:]+)(?::-([^}]*))?\}`)
	return re.ReplaceAllStringFunc(value, func(match string) string {
		parts := re.FindStringSubmatch(match)
		if len(parts) < 2 {
			return match
		}
		if val := os.Getenv(parts[1]); val != "" {
			return val
		}
		if len(parts) >= 3 {
			return parts[2]
		}
		return ""
	})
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
