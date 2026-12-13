package utils

import (
	"os"
	"testing"

	"aitoys/aitoysapi/manage/config"
)

func TestMain(m *testing.M) {
	config.GetConfigManager().LimitsConfig = &config.LimitsConfig{VoiceSampleMaxBytes: 10 * 1024 * 1024}
	os.Exit(m.Run())
}
