package utils

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"aitoys/aitoysapi/manage/config"
)

func withTempStorageDir(t *testing.T) string {
	t.Helper()

	dir := t.TempDir()
	oldWd, err := os.Getwd()
	if err != nil {
		t.Fatalf("获取当前目录失败: %v", err)
	}
	if err := os.Chdir(dir); err != nil {
		t.Fatalf("切换工作目录失败: %v", err)
	}
	t.Cleanup(func() {
		_ = os.Chdir(oldWd)
	})

	return filepath.Join(dir, VoiceSampleStorageDir)
}

// withVoiceSampleLimit 临时设置上传上限，测试结束后还原。
func withVoiceSampleLimit(t *testing.T, limit int64) {
	t.Helper()
	cm := config.GetConfigManager()
	origin := cm.LimitsConfig
	cm.LimitsConfig = &config.LimitsConfig{VoiceSampleMaxBytes: limit}
	t.Cleanup(func() { cm.LimitsConfig = origin })
}

// TestSaveVoiceSampleSuccess 保存合法 wav 文件应成功并返回可访问 URL。
func TestSaveVoiceSampleSuccess(t *testing.T) {
	withTempStorageDir(t)

	payload := []byte("RIFF....WAVEfmt ")
	res, err := SaveVoiceSample(bytes.NewReader(payload), "sample.wav", int64(len(payload)))
	if err != nil {
		t.Fatalf("保存语音样本失败: %v", err)
	}
	if res == nil {
		t.Fatal("保存结果不应为 nil")
	}
	if !strings.HasPrefix(res.URL, "/static/voice-samples/") {
		t.Fatalf("URL 前缀不正确: %s", res.URL)
	}
	if !strings.HasSuffix(res.URL, ".wav") {
		t.Fatalf("URL 后缀不正确: %s", res.URL)
	}
	if res.MimeType != "audio/wav" {
		t.Fatalf("MIME 类型不正确: 期望 audio/wav, 实际 %s", res.MimeType)
	}
	if res.SizeBytes != int64(len(payload)) {
		t.Fatalf("文件大小不正确: 期望 %d, 实际 %d", len(payload), res.SizeBytes)
	}

	// 文件应真实落盘且内容一致
	data, err := os.ReadFile(res.StoragePath)
	if err != nil {
		t.Fatalf("读取落盘文件失败: %v", err)
	}
	if !bytes.Equal(data, payload) {
		t.Fatalf("落盘内容与原始内容不一致")
	}
}

// TestSaveVoiceSampleAllFormats 覆盖所有允许的音频扩展名。
func TestSaveVoiceSampleAllFormats(t *testing.T) {
	withTempStorageDir(t)

	cases := []struct {
		filename string
		mime     string
	}{
		{"a.wav", "audio/wav"},
		{"a.mp3", "audio/mpeg"},
		{"a.m4a", "audio/mp4"},
		{"a.aac", "audio/aac"},
		{"a.ogg", "audio/ogg"},
		{"a.flac", "audio/flac"},
	}

	for _, c := range cases {
		payload := []byte("data")
		res, err := SaveVoiceSample(bytes.NewReader(payload), c.filename, int64(len(payload)))
		if err != nil {
			t.Fatalf("保存 %s 失败: %v", c.filename, err)
		}
		if res.MimeType != c.mime {
			t.Fatalf("%s MIME 不匹配: 期望 %s, 实际 %s", c.filename, c.mime, res.MimeType)
		}
	}
}

// TestSaveVoiceSampleUppercaseExt 大写扩展名应被规范化为小写后接受。
func TestSaveVoiceSampleUppercaseExt(t *testing.T) {
	withTempStorageDir(t)

	payload := []byte("data")
	res, err := SaveVoiceSample(bytes.NewReader(payload), "SAMPLE.WAV", int64(len(payload)))
	if err != nil {
		t.Fatalf("大写扩展名应被接受: %v", err)
	}
	if !strings.HasSuffix(res.URL, ".wav") {
		t.Fatalf("扩展名未规范化为小写: %s", res.URL)
	}
}

// TestSaveVoiceSampleEmptyFile 空文件应报错。
func TestSaveVoiceSampleEmptyFile(t *testing.T) {
	withTempStorageDir(t)

	_, err := SaveVoiceSample(bytes.NewReader(nil), "a.wav", 0)
	if err == nil {
		t.Fatal("空文件应返回错误")
	}
}

// TestSaveVoiceSampleTooLarge 超过大小上限应报错。
func TestSaveVoiceSampleTooLarge(t *testing.T) {
	withTempStorageDir(t)
	withVoiceSampleLimit(t, 1024)

	_, err := SaveVoiceSample(bytes.NewReader([]byte("x")), "a.wav", 1025)
	if err != ErrVoiceSampleTooLarge {
		t.Fatalf("应返回 ErrVoiceSampleTooLarge, 实际 %v", err)
	}
}

// TestSaveVoiceSampleUnsupportedFormat 不支持的格式应报错。
func TestSaveVoiceSampleUnsupportedFormat(t *testing.T) {
	withTempStorageDir(t)

	_, err := SaveVoiceSample(bytes.NewReader([]byte("x")), "a.exe", 1)
	if err == nil {
		t.Fatal("不支持的格式应返回错误")
	}
	if !strings.Contains(err.Error(), "unsupported audio format") {
		t.Fatalf("错误信息不匹配: %v", err)
	}
}

// TestSaveVoiceSampleNoExtension 无扩展名应报错。
func TestSaveVoiceSampleNoExtension(t *testing.T) {
	withTempStorageDir(t)

	_, err := SaveVoiceSample(bytes.NewReader([]byte("x")), "noext", 1)
	if err == nil {
		t.Fatal("无扩展名应返回错误")
	}
}

// TestSaveVoiceSampleUniqueFilenames 连续保存应生成不重名的文件。
func TestSaveVoiceSampleUniqueFilenames(t *testing.T) {
	withTempStorageDir(t)

	payload := []byte("data")
	seen := make(map[string]bool)

	for i := 0; i < 20; i++ {
		res, err := SaveVoiceSample(bytes.NewReader(payload), "a.wav", int64(len(payload)))
		if err != nil {
			t.Fatalf("第 %d 次保存失败: %v", i, err)
		}
		if seen[res.StoragePath] {
			t.Fatalf("文件名重复: %s", res.StoragePath)
		}
		seen[res.StoragePath] = true
	}
}

// TestDetectMimeType 校验 MIME 类型探测。
func TestDetectMimeType(t *testing.T) {
	cases := []struct {
		filename string
		expected string
	}{
		{"a.wav", "audio/wav"},
		{"a.mp3", "audio/mpeg"},
		{"a.json", "application/json"},
		{"a.txt", "text/plain; charset=utf-8"},
	}

	for _, c := range cases {
		got := DetectMimeType(c.filename)
		if !strings.Contains(got, c.expected) {
			t.Fatalf("%s MIME 不匹配: 期望包含 %s, 实际 %s", c.filename, c.expected, got)
		}
	}
}

// TestDetectMimeTypeUnknown 未知扩展名应回落到 application/octet-stream。
func TestDetectMimeTypeUnknown(t *testing.T) {
	got := DetectMimeType("a.unknownext")
	if got != "application/octet-stream" {
		t.Fatalf("未知类型应返回 application/octet-stream, 实际 %s", got)
	}
}

// TestRemoveFile 删除已存在文件应成功。
func TestRemoveFile(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "f.txt")
	if err := os.WriteFile(path, []byte("x"), 0o644); err != nil {
		t.Fatalf("准备测试文件失败: %v", err)
	}

	if err := RemoveFile(path); err != nil {
		t.Fatalf("删除文件失败: %v", err)
	}
	if _, err := os.Stat(path); !os.IsNotExist(err) {
		t.Fatal("文件应已被删除")
	}
}

// TestRemoveFileEmptyPath 空路径应直接返回 nil。
func TestRemoveFileEmptyPath(t *testing.T) {
	if err := RemoveFile(""); err != nil {
		t.Fatalf("空路径应返回 nil, 实际 %v", err)
	}
}

// TestRemoveFileByURL 根据静态 URL 反推路径并删除。
func TestRemoveFileByURL(t *testing.T) {
	dir := withTempStorageDir(t)

	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatalf("创建目录失败: %v", err)
	}
	name := "sample_abc.wav"
	path := filepath.Join(dir, name)
	if err := os.WriteFile(path, []byte("x"), 0o644); err != nil {
		t.Fatalf("准备测试文件失败: %v", err)
	}

	if err := RemoveFileByURL("/static/voice-samples/" + name); err != nil {
		t.Fatalf("按 URL 删除失败: %v", err)
	}
	if _, err := os.Stat(path); !os.IsNotExist(err) {
		t.Fatal("文件应已被删除")
	}
}

// TestRemoveFileByURLNonStatic 非 /static/ 前缀的 URL 应忽略。
func TestRemoveFileByURLNonStatic(t *testing.T) {
	if err := RemoveFileByURL("https://example.com/a.wav"); err != nil {
		t.Fatalf("非静态 URL 应忽略并返回 nil, 实际 %v", err)
	}
}

// TestRemoveFileByURLEmpty 空 URL 应返回 nil。
func TestRemoveFileByURLEmpty(t *testing.T) {
	if err := RemoveFileByURL(""); err != nil {
		t.Fatalf("空 URL 应返回 nil, 实际 %v", err)
	}
}

func TestRemoveFileByURLPathTraversal(t *testing.T) {
	dir := withTempStorageDir(t)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		t.Fatalf("创建目录失败: %v", err)
	}

	// 构造一个位于存储目录之外的受害文件
	victim := filepath.Join(filepath.Dir(dir), "victim.txt")
	if err := os.WriteFile(victim, []byte("x"), 0o644); err != nil {
		t.Fatalf("准备测试文件失败: %v", err)
	}
	t.Cleanup(func() { _ = os.Remove(victim) })

	if err := RemoveFileByURL("/static/voice-samples/../victim.txt"); err == nil {
		t.Fatal("存储目录内不存在该文件，应返回错误")
	}

	// 关键断言：目录外的文件未被触碰
	if _, err := os.Stat(victim); err != nil {
		t.Fatal("目录外文件不应被删除（路径穿越防护失效）")
	}
}
