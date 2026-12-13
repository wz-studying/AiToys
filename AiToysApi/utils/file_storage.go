package utils

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"mime"
	"path/filepath"
	"strings"
	"time"

	"aitoys/aitoysapi/manage/config"
)

// AllowedVoiceSampleExt 允许的语音样本文件扩展名（小写，不含点）
var AllowedVoiceSampleExt = map[string]string{
	"wav":  "audio/wav",
	"mp3":  "audio/mpeg",
	"m4a":  "audio/mp4",
	"aac":  "audio/aac",
	"ogg":  "audio/ogg",
	"flac": "audio/flac",
}

// VoiceSampleMaxBytes 单个语音样本最大字节数，由配置提供。
func VoiceSampleMaxBytes() int64 {
	return config.GetConfigManager().LimitsConfig.VoiceSampleMaxBytes
}

// VoiceSampleStorageDir 语音样本存储根目录（相对可执行文件）
const VoiceSampleStorageDir = "storage/voice-samples"

// ErrUnsupportedAudioFormat 不支持的音频格式
var ErrUnsupportedAudioFormat = errors.New("unsupported audio format")

// ErrVoiceSampleTooLarge 语音样本文件过大
var ErrVoiceSampleTooLarge = errors.New("voice sample file too large")

// VoiceSampleSaveResult 语音样本保存结果
type VoiceSampleSaveResult struct {
	URL         string
	StoragePath string
	SizeBytes   int64
	MimeType    string
}

// SaveVoiceSample 将上传的语音样本写入本地存储并返回可访问的 URL。
// fileReader 由调用方传入（例如 multipart.File），handler 负责关闭。
func SaveVoiceSample(fileReader io.Reader, originalFilename string, size int64) (*VoiceSampleSaveResult, error) {
	if size <= 0 {
		return nil, errors.New("voice sample file is empty")
	}
	if size > VoiceSampleMaxBytes() {
		return nil, ErrVoiceSampleTooLarge
	}

	ext := strings.ToLower(strings.TrimPrefix(filepath.Ext(originalFilename), "."))
	mimeType, ok := AllowedVoiceSampleExt[ext]
	if !ok {
		return nil, fmt.Errorf("%w: %s", ErrUnsupportedAudioFormat, ext)
	}

	// 文件名：unixnano + 16 字节随机 hex
	randomBytes := make([]byte, 16)
	if _, err := rand.Read(randomBytes); err != nil {
		return nil, fmt.Errorf("生成随机文件名失败: %w", err)
	}
	filename := fmt.Sprintf("%d_%s.%s", time.Now().UnixNano(), hex.EncodeToString(randomBytes), ext)

	dir := filepath.Join(VoiceSampleStorageDir)
	if err := ensureDir(dir); err != nil {
		return nil, err
	}

	fullPath := filepath.Join(dir, filename)
	dst, err := createFile(fullPath)
	if err != nil {
		return nil, err
	}
	defer dst.Close()

	written, err := io.Copy(dst, fileReader)
	if err != nil {
		_ = removeFile(fullPath)
		return nil, fmt.Errorf("写入语音样本失败: %w", err)
	}

	return &VoiceSampleSaveResult{
		URL:         "/static/voice-samples/" + filename,
		StoragePath: fullPath,
		SizeBytes:   written,
		MimeType:    mimeType,
	}, nil
}

// DetectMimeType 根据扩展名解析 Content-Type，未知时返回 application/octet-stream
func DetectMimeType(filename string) string {
	if t := mime.TypeByExtension(filepath.Ext(filename)); t != "" {
		return t
	}
	return "application/octet-stream"
}
