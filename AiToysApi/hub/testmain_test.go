package hub

import (
	"os"
	"testing"

	"aitoys/aitoysapi/manage/config"
)

// TestMain 为 Hub 测试注入 limits 配置，避免依赖真实配置文件。
func TestMain(m *testing.M) {
	config.GetConfigManager().LimitsConfig = &config.LimitsConfig{
		PollEventLimit: 256,
		SendBufferSize: 64,
		PollTTLSeconds: 3600,
		PollRetryMs:    100,
	}
	os.Exit(m.Run())
}
