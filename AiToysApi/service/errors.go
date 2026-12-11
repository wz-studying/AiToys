package service

import (
	"errors"

	"aitoys/aitoysapi/repository"
)

// 领域错误。handler 通过 errors.Is 映射业务码。
var (
	// ErrNotFound 资源不存在或无权访问。
	ErrNotFound = errors.New("资源不存在")
	// ErrInsufficientPoints 可用积分不足。
	ErrInsufficientPoints = repository.ErrInsufficientPoints
	// ErrPointsAccountNotFound 积分账户不存在。
	ErrPointsAccountNotFound = repository.ErrPointsAccountNotFound
	// ErrAlreadyCheckedIn 今日已打卡。
	ErrAlreadyCheckedIn = errors.New("今日已打卡")
	// ErrForbidden 无权操作该资源。
	ErrForbidden = errors.New("无权操作该资源")
)
