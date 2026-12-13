package config

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// writeEnvFile 在指定目录写入 .env 并返回路径。
func writeEnvFile(t *testing.T, dir, content string) string {
	t.Helper()
	path := filepath.Join(dir, ".env")
	if err := os.WriteFile(path, []byte(content), 0o644); err != nil {
		t.Fatalf("写入 env 文件失败: %v", err)
	}
	return path
}

// writeYamlFile 在指定目录写入 YAML 配置并返回路径。
func writeYamlFile(t *testing.T, dir, content string) string {
	t.Helper()
	path := filepath.Join(dir, "dev.yml")
	if err := os.WriteFile(path, []byte(content), 0o644); err != nil {
		t.Fatalf("写入 YAML 失败: %v", err)
	}
	return path
}

func newTestManager(configPath string) *ConfigManager {
	return &ConfigManager{configPath: configPath}
}

// testServerLimitsYAML 完整的 server/limits 段，供加载成功用例复用。
const testServerLimitsYAML = `server:
  read_timeout_seconds: 15
  write_timeout_seconds: 30
  idle_timeout_seconds: 60
  shutdown_timeout_seconds: 10
  stats_aggregate_interval_seconds: 3600
  retention_clean_interval_seconds: 3600
  revocation_clean_interval_seconds: 600
  rate_limit_rps: 100
  rate_limit_burst: 200
  rate_limit_redis_timeout_ms: 200
  cors_max_age_seconds: 43200
limits:
  default_page_size: 20
  max_page_size: 100
  list_max_page_size: 200
  ws_read_timeout_seconds: 60
  ws_write_timeout_seconds: 10
  ws_max_msg_size: 4096
  ws_poll_wait_seconds: 25
  ws_heartbeat_seconds: 30
  poll_event_limit: 256
  send_buffer_size: 64
  poll_ttl_seconds: 3600
  poll_retry_ms: 100
  weekly_stats_ttl_seconds: 300
  weekly_stats_cache_max: 10000
  weekly_stats_redis_timeout_ms: 500
  max_login_attempts: 5
  login_lock_minutes: 15
  chat_history_limit: 10
  voice_sample_max_bytes: 10485760
`

// TestParseEnvFileBasic 基础 KEY=VALUE 解析。
func TestParseEnvFileBasic(t *testing.T) {
	env := parseEnvFile("POSTGRES_HOST=localhost\nPOSTGRES_PORT=5432\n")
	if env["POSTGRES_HOST"] != "localhost" {
		t.Fatalf("POSTGRES_HOST 解析错误: %q", env["POSTGRES_HOST"])
	}
	if env["POSTGRES_PORT"] != "5432" {
		t.Fatalf("POSTGRES_PORT 解析错误: %q", env["POSTGRES_PORT"])
	}
}

// TestParseEnvFileComments 注释行与空行应被忽略。
func TestParseEnvFileComments(t *testing.T) {
	content := "# 这是注释\n\n   \nPOSTGRES_HOST=localhost\n# 另一个注释\n"
	env := parseEnvFile(content)
	if len(env) != 1 {
		t.Fatalf("应只解析出 1 个键, 实际 %d: %v", len(env), env)
	}
	if env["POSTGRES_HOST"] != "localhost" {
		t.Fatalf("解析错误: %v", env)
	}
}

// TestParseEnvFileExport 支持 export 前缀写法。
func TestParseEnvFileExport(t *testing.T) {
	env := parseEnvFile("export POSTGRES_HOST=db.example.com\n")
	if env["POSTGRES_HOST"] != "db.example.com" {
		t.Fatalf("export 写法解析错误: %v", env)
	}
}

// TestParseEnvFileQuotes 引号包裹的值应被剥离。
func TestParseEnvFileQuotes(t *testing.T) {
	cases := []struct {
		line     string
		expected string
	}{
		{`POSTGRES_PASSWORD="secret"`, "secret"},
		{`POSTGRES_PASSWORD='secret'`, "secret"},
		{`POSTGRES_PASSWORD=secret`, "secret"},
	}
	for _, c := range cases {
		env := parseEnvFile(c.line)
		if env["POSTGRES_PASSWORD"] != c.expected {
			t.Fatalf("引号处理错误: 输入 %q, 期望 %q, 实际 %q", c.line, c.expected, env["POSTGRES_PASSWORD"])
		}
	}
}

// TestParseEnvFileValueWithEquals 值中包含等号时只按首个等号切分。
func TestParseEnvFileValueWithEquals(t *testing.T) {
	env := parseEnvFile("POSTGRES_PASSWORD=a=b=c\n")
	if env["POSTGRES_PASSWORD"] != "a=b=c" {
		t.Fatalf("等号切分错误: %q", env["POSTGRES_PASSWORD"])
	}
}

// TestParseEnvFileEmptyValue 空值应保留为空字符串。
func TestParseEnvFileEmptyValue(t *testing.T) {
	env := parseEnvFile("POSTGRES_HOST=\n")
	got, ok := env["POSTGRES_HOST"]
	if !ok {
		t.Fatal("空值键应存在")
	}
	if got != "" {
		t.Fatalf("空值应为空字符串, 实际 %q", got)
	}
}

// TestParseEnvFileCRLF Windows 换行符应被正确处理。
func TestParseEnvFileCRLF(t *testing.T) {
	env := parseEnvFile("POSTGRES_HOST=localhost\r\nPOSTGRES_PORT=5432\r\n")
	if env["POSTGRES_HOST"] != "localhost" {
		t.Fatalf("CRLF 解析错误: %v", env)
	}
	if env["POSTGRES_PORT"] != "5432" {
		t.Fatalf("CRLF 解析错误: %v", env)
	}
}

// TestLoadMissingYaml 配置文件不存在时应报错。
func TestLoadMissingYaml(t *testing.T) {
	dir := t.TempDir()
	m := newTestManager(filepath.Join(dir, "missing.yml"))
	if err := m.Load(); err == nil {
		t.Fatal("配置文件不存在时应返回错误")
	}
}

// TestLoadMissingEnvFile env 文件缺失时应报错。
func TestLoadMissingEnvFile(t *testing.T) {
	dir := t.TempDir()
	yamlPath := writeYamlFile(t, dir, "app:\n  name: aitoys\n  env: dev\n  port: 8080\n")
	m := newTestManager(yamlPath)
	if err := m.Load(); err == nil {
		t.Fatal("env 文件不存在时应返回错误")
	}
}

// TestLoadMissingRequiredFields env 缺少必填项时应报错并指出缺失的占位符。
func TestLoadMissingRequiredFields(t *testing.T) {
	dir := t.TempDir()
	yamlPath := writeYamlFile(t, dir, "app:\n  name: aitoys\n  env: dev\n  port: 8080\ndatabase:\n  host: \"${POSTGRES_HOST}\"\n  port: 5432\n  name: aitoys\n  pool_size: 10\n  conn_max_lifetime_seconds: 3600\nredis:\n  host: localhost\n  port: 6379\njwt:\n  secret: \"${JWT_SECRET}\"\n")
	writeEnvFile(t, dir, "POSTGRES_HOST=localhost\n")
	t.Setenv("JWT_SECRET", "")
	t.Setenv("POSTGRES_HOST", "")

	m := newTestManager(yamlPath)
	err := m.Load()
	if err == nil {
		t.Fatal("缺少 JWT 密钥时应返回错误")
	}
	if !strings.Contains(err.Error(), "JWT_SECRET") {
		t.Fatalf("错误信息应包含缺失项 JWT_SECRET, 实际: %s", err)
	}
}

// TestLoadSuccess 完整配置应加载成功并生成 DSN。
func TestLoadSuccess(t *testing.T) {
	dir := t.TempDir()
	yamlPath := writeYamlFile(t, dir, "app:\n  name: aitoys\n  env: dev\n  port: 8080\ndatabase:\n  host: \"${POSTGRES_HOST}\"\n  port: 5432\n  name: \"${POSTGRES_DB}\"\n  user: \"${POSTGRES_USER}\"\n  password: \"${POSTGRES_PASSWORD}\"\n  pool_size: 10\n  max_overflow: 20\n  conn_max_lifetime_seconds: 3600\nredis:\n  host: \"${REDIS_HOST}\"\n  port: 6379\n  password: \"${REDIS_PASSWORD}\"\njwt:\n  secret: \"${JWT_SECRET}\"\n  access_ttl_seconds: 3600\n"+testServerLimitsYAML)
	writeEnvFile(t, dir, "POSTGRES_HOST=envhost\nPOSTGRES_PORT=5433\nPOSTGRES_DB=envdb\nPOSTGRES_USER=envuser\nPOSTGRES_PASSWORD=envpass\nREDIS_HOST=redis-host\nREDIS_PASSWORD=redis-pass\nJWT_SECRET="+strings.Repeat("k", 32)+"\n")

	m := newTestManager(yamlPath)
	if err := m.Load(); err != nil {
		t.Fatalf("加载配置失败: %v", err)
	}

	if m.AppConfig == nil || m.AppConfig.Name != "aitoys" {
		t.Fatalf("App 配置不正确: %+v", m.AppConfig)
	}
	if m.AppConfig.Port != 8080 {
		t.Fatalf("端口不正确: %d", m.AppConfig.Port)
	}

	// 占位符由 .env 展开
	if m.DBConfig.Host != "envhost" {
		t.Fatalf("POSTGRES_HOST 未展开: %s", m.DBConfig.Host)
	}
	if m.RedisConfig.Host != "redis-host" || m.RedisConfig.Password != "redis-pass" {
		t.Fatalf("Redis 占位符未展开: %+v", m.RedisConfig)
	}
	if m.JWTConfig == nil || m.JWTConfig.AccessTTLSeconds != 3600 {
		t.Fatalf("JWT 配置不正确: %+v", m.JWTConfig)
	}

	dsn := m.GetDSN()
	for _, want := range []string{"host=envhost", "port=5432", "dbname=envdb", "user=envuser", "password=envpass"} {
		if !strings.Contains(dsn, want) {
			t.Fatalf("DSN 应包含 %q, 实际: %s", want, dsn)
		}
	}

	if pool, overflow := m.PoolConfig(); pool != 10 || overflow != 20 {
		t.Fatalf("连接池配置不正确: pool=%d overflow=%d", pool, overflow)
	}
}

// TestLoadMissingPoolSize 校验缺少 pool_size 时直接报错。
func TestLoadMissingPoolSize(t *testing.T) {
	dir := t.TempDir()
	yamlPath := writeYamlFile(t, dir, "app:\n  name: aitoys\ndatabase:\n  host: h\n  port: 5432\n  name: d\n")
	writeEnvFile(t, dir, "POSTGRES_HOST=h\nPOSTGRES_PORT=5432\nPOSTGRES_DB=d\nPOSTGRES_USER=u\nPOSTGRES_PASSWORD=p\n")

	m := newTestManager(yamlPath)
	if err := m.Load(); err == nil {
		t.Fatal("缺少 pool_size 时应返回错误")
	}
}

// TestLoadMissingRedis Redis 配置缺失时应报错。
func TestLoadMissingRedis(t *testing.T) {
	dir := t.TempDir()
	yamlPath := writeYamlFile(t, dir, "app:\n  name: aitoys\ndatabase:\n  host: h\n  port: 5432\n  name: d\n  pool_size: 10\njwt:\n  secret: \""+strings.Repeat("k", 32)+"\"\n")
	writeEnvFile(t, dir, "POSTGRES_HOST=h\nPOSTGRES_PORT=5432\nPOSTGRES_DB=d\nPOSTGRES_USER=u\nPOSTGRES_PASSWORD=p\n")

	m := newTestManager(yamlPath)
	if err := m.Load(); err == nil {
		t.Fatal("缺少 Redis 配置时应返回错误")
	}
}

// TestGetDSNFormat 校验 DSN 生成格式。
func TestGetDSNFormat(t *testing.T) {
	m := &ConfigManager{
		DBConfig: &DBConfig{
			Host:     "h",
			Port:     5432,
			DBName:   "d",
			User:     "u",
			Password: "p",
		},
	}
	expected := "host=h port=5432 dbname=d user=u password=p sslmode=disable"
	if got := m.GetDSN(); got != expected {
		t.Fatalf("DSN 不匹配: 期望 %q, 实际 %q", expected, got)
	}
}

// TestConfigManagerSingleton 全局单例应唯一。
func TestConfigManagerSingleton(t *testing.T) {
	a := GetConfigManager()
	b := GetConfigManager()
	if a != b {
		t.Fatal("GetConfigManager 应返回同一单例")
	}
}

// TestGetConfigPathFromEnv CONFIG_PATH 环境变量应优先生效。
func TestGetConfigPathFromEnv(t *testing.T) {
	t.Setenv("CONFIG_PATH", "/custom/path/config.yml")
	cm := &ConfigManager{configPath: getConfigPath()}
	if cm.configPath != "/custom/path/config.yml" {
		t.Fatalf("CONFIG_PATH 未生效: %s", cm.configPath)
	}
}

// TestGetConfigPathByAppEnv 未设置 CONFIG_PATH 时按 APP_ENV 选择。
func TestGetConfigPathByAppEnv(t *testing.T) {
	t.Setenv("CONFIG_PATH", "")
	t.Setenv("APP_ENV", "prod")

	path := getConfigPath()
	if !strings.HasSuffix(path, filepath.Join("config", "prod.yml")) {
		t.Fatalf("配置路径不正确: %s", path)
	}
}

// TestGetConfigPathDefaultEnv 未设置 APP_ENV 时默认 dev。
func TestGetConfigPathDefaultEnv(t *testing.T) {
	t.Setenv("CONFIG_PATH", "")
	t.Setenv("APP_ENV", "")

	path := getConfigPath()
	if !strings.HasSuffix(path, filepath.Join("config", "dev.yml")) {
		t.Fatalf("配置路径不正确: %s", path)
	}
}

// TestGetDotEnvPathFromEnvFile ENV_FILE 环境变量应优先生效。
func TestGetDotEnvPathFromEnvFile(t *testing.T) {
	t.Setenv("ENV_FILE", "/custom/env/.env")
	m := &ConfigManager{configPath: "/x/dev.yml"}
	if got := m.getDotEnvPath(); got != "/custom/env/.env" {
		t.Fatalf("ENV_FILE 未生效: %s", got)
	}
}

// TestGetDotEnvPathDefault 默认与 YAML 同目录，按 APP_ENV 选择文件。
func TestGetDotEnvPathDefault(t *testing.T) {
	t.Setenv("ENV_FILE", "")
	t.Setenv("APP_ENV", "")
	m := &ConfigManager{configPath: filepath.Join("config", "dev.yml")}
	if got := m.getDotEnvPath(); got != filepath.Join("config", ".env") {
		t.Fatalf("默认路径不正确: %s", got)
	}

	t.Setenv("APP_ENV", "prod")
	if got := m.getDotEnvPath(); got != filepath.Join("config", ".env.production") {
		t.Fatalf("生产路径不正确: %s", got)
	}
}

// TestExpandEnvValue 占位符展开：环境变量优先，其次默认值，最后空串。
func TestExpandEnvValue(t *testing.T) {
	t.Setenv("FOO_ENV", "hello")
	cases := map[string]string{
		"${FOO_ENV}":          "hello",
		"${MISSING_ENV:-def}": "def",
		"${MISSING_ENV}":      "",
		"plain":               "plain",
	}
	for input, want := range cases {
		if got := expandEnvValue(input); got != want {
			t.Fatalf("expandEnvValue(%q) = %q, 期望 %q", input, got, want)
		}
	}
}

// TestHelperSplitLines 校验多行切分。
func TestHelperSplitLines(t *testing.T) {
	got := splitLines("a\nb\r\nc")
	if len(got) != 3 {
		t.Fatalf("应切分为 3 段, 实际 %d: %v", len(got), got)
	}
	if got[0] != "a" || got[1] != "b" || got[2] != "c" {
		t.Fatalf("切分结果不正确: %v", got)
	}
}

// TestHelperTrimSpace 校验去空白（仅去除空格与制表符，不含换行）。
func TestHelperTrimSpace(t *testing.T) {
	cases := []struct {
		input    string
		expected string
	}{
		{"  \t hello \n ", "hello \n"},
		{"hello", "hello"},
		{"   ", ""},
		{"\ta\t", "a"},
	}
	for _, c := range cases {
		if got := trimSpace(c.input); got != c.expected {
			t.Fatalf("trimSpace(%q) 不匹配: 期望 %q, 实际 %q", c.input, c.expected, got)
		}
	}
}

// TestHelperStartsWith 校验前缀判断。
func TestHelperStartsWith(t *testing.T) {
	if !startsWith("export KEY", "export ") {
		t.Fatal("应以 export 开头")
	}
	if startsWith("exp", "export ") {
		t.Fatal("不应匹配")
	}
}

// TestHelperSplitFirst 校验首个分隔符切分。
func TestHelperSplitFirst(t *testing.T) {
	key, value, found := splitFirst("KEY=VALUE=EXTRA", "=")
	if !found || key != "KEY" || value != "VALUE=EXTRA" {
		t.Fatalf("splitFirst 不正确: %q %q %v", key, value, found)
	}
}
