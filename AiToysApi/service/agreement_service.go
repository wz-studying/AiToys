package service

import (
	"context"
	"errors"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// AgreementService 协议业务逻辑
type AgreementService struct {
	agreementRepo *repository.AgreementRepository
}

// NewAgreementService 创建协议 Service 实例
func NewAgreementService(agreementRepo *repository.AgreementRepository) *AgreementService {
	return &AgreementService{agreementRepo: agreementRepo}
}

// AgreementItem 协议项响应
//
// 字段含义：
//  - version: 协议版本号
//  - title: 协议标题（如"用户协议"）
//  - content: 协议正文（纯文本，保留换行）
//  - effective_at: 协议生效时间（RFC3339 格式，UTC 时区）
type AgreementItem struct {
	Version     string `json:"version"`
	Title       string `json:"title"`
	Content     string `json:"content"`
	EffectiveAt string `json:"effective_at"`
}

// AgreementLatestResp latest=true 时的单条响应包装
type AgreementLatestResp struct {
	Agreement AgreementItem `json:"agreement"`
}

// AgreementListResp 列模式时的响应包装
type AgreementListResp struct {
	Agreements []AgreementItem `json:"agreements"`
}

// ValidateType 校验 type 参数
func ValidateAgreementType(t entity.AgreementType) (entity.AgreementType, error) {
	if !t.IsValid() {
		return "", errors.New("type 参数错误，仅支持 user / privacy")
	}
	return t, nil
}

// GetLatest 获取指定类型最新版本的协议
func (s *AgreementService) GetLatest(ctx context.Context, t entity.AgreementType) (*AgreementItem, error) {
	t, err := ValidateAgreementType(t)
	if err != nil {
		return nil, err
	}

	row, err := s.agreementRepo.FindLatestByType(ctx, t)
	if err != nil {
		return nil, err
	}
	if row == nil {
		return nil, ErrAgreementNotFound
	}
	return toAgreementItem(row), nil
}

// List 获取指定类型所有历史版本协议
func (s *AgreementService) List(ctx context.Context, t entity.AgreementType, limit int) ([]AgreementItem, error) {
	t, err := ValidateAgreementType(t)
	if err != nil {
		return nil, err
	}
	rows, err := s.agreementRepo.ListByType(ctx, t, limit)
	if err != nil {
		return nil, err
	}
	if len(rows) == 0 {
		return nil, ErrAgreementNotFound
	}
	items := make([]AgreementItem, 0, len(rows))
	for _, r := range rows {
		items = append(items, *toAgreementItem(r))
	}
	return items, nil
}

func toAgreementItem(r *entity.AgreementDOEntity) *AgreementItem {
	return &AgreementItem{
		Version:     r.Version,
		Title:       r.Title,
		Content:     r.Content,
		EffectiveAt: r.EffectiveAt.UTC().Format("2006-01-02T15:04:05Z"),
	}
}

// ErrAgreementNotFound 协议不存在
var ErrAgreementNotFound = errors.New("agreement not found")