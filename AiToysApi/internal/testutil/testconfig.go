package testutil

import (
	"aitoys/aitoysapi/manage/config"
)

type TestConfig struct {
	Server config.ServerConfig
	Limits config.LimitsConfig
}

// DefaultTestConfig 返回与 config/dev.yml 一致的默认测试配置。
func DefaultTestConfig() TestConfig {
	return TestConfig{
		Server: config.ServerConfig{
			ReadTimeoutSeconds:             15,
			WriteTimeoutSeconds:            30,
			IdleTimeoutSeconds:             60,
			ShutdownTimeoutSeconds:         10,
			StatsAggregateIntervalSeconds:  3600,
			RetentionCleanIntervalSeconds:  3600,
			RevocationCleanIntervalSeconds: 600,
			RateLimitRPS:                   100,
			RateLimitBurst:                 200,
			RateLimitRedisTimeoutMs:        200,
			CorsMaxAgeSeconds:              43200,
		},
		Limits: config.LimitsConfig{
			DefaultPageSize:           20,
			MaxPageSize:               100,
			ListMaxPageSize:           200,
			WSReadTimeoutSeconds:      60,
			WSWriteTimeoutSeconds:     10,
			WSMaxMsgSize:              4096,
			WSPollWaitSeconds:         25,
			WSHeartbeatSeconds:        30,
			PollEventLimit:            256,
			SendBufferSize:            64,
			PollTTLSeconds:            3600,
			PollRetryMs:               100,
			WeeklyStatsTTLSeconds:     300,
			WeeklyStatsCacheMax:       10000,
			WeeklyStatsRedisTimeoutMs: 500,
			MaxLoginAttempts:          5,
			LoginLockMinutes:          15,
			ChatHistoryLimit:          10,
			VoiceSampleMaxBytes:       10 * 1024 * 1024,
		},
	}
}

// ApplyTestConfig 把默认测试配置写入全局配置管理器。
func ApplyTestConfig() {
	cfg := DefaultTestConfig()
	cm := config.GetConfigManager()
	server := cfg.Server
	limits := cfg.Limits
	cm.ServerConfig = &server
	cm.LimitsConfig = &limits
}
