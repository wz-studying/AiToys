package utils

import (
	"os"
	"path/filepath"
	"strings"
)

// RemoveFile 删除本地存储中的文件（按路径）
func RemoveFile(path string) error {
	if path == "" {
		return nil
	}
	return os.Remove(path)
}

// RemoveFileByURL 根据静态资源 URL 反推本地路径并删除
func RemoveFileByURL(url string) error {
	if url == "" {
		return nil
	}
	if !strings.HasPrefix(url, "/static/") {
		return nil
	}
	rel := strings.TrimPrefix(url, "/static/")
	dir := filepath.Join(VoiceSampleStorageDir)
	target := filepath.Join(dir, filepath.Base(rel))
	return RemoveFile(target)
}

// ensureDir 确保目录存在，不存在则递归创建
func ensureDir(dir string) error {
	return os.MkdirAll(dir, 0o755)
}

// createFile 创建并打开用于写入的文件
func createFile(path string) (*os.File, error) {
	return os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_TRUNC, 0o644)
}

// removeFile 删除文件（用于写入失败时回滚）
func removeFile(path string) error {
	if path == "" {
		return nil
	}
	return os.Remove(path)
}
