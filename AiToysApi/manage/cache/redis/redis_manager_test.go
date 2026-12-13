package redis

import (
	"testing"
)

// TestInitFailsAfterRetries 地址不可达时应重试 3 次后返回错误。
func TestInitFailsAfterRetries(t *testing.T) {
	m := &Manager{}
	// 保留端口上无人监听，连接必然失败
	m.SetConfig(Config{Addr: "127.0.0.1:1"})

	err := m.Init()
	if err == nil {
		t.Fatal("不可达地址应返回错误")
	}
	if _, clientErr := m.Client(); clientErr == nil {
		t.Fatal("初始化失败后不应存在客户端")
	}
}

// TestInitRejectsMissingAddr 地址缺失时直接报错，不做重试。
func TestInitRejectsMissingAddr(t *testing.T) {
	m := &Manager{}
	if err := m.Init(); err == nil {
		t.Fatal("缺少地址应返回错误")
	}
}
