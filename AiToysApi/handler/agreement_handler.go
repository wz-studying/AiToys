package handler

import (
	"strconv"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// AgreementHandler 协议 HTTP 处理器
type AgreementHandler struct {
	agreementSvc *service.AgreementService
}

// NewAgreementHandler 创建协议 Handler
func NewAgreementHandler(agreementSvc *service.AgreementService) *AgreementHandler {
	return &AgreementHandler{agreementSvc: agreementSvc}
}

// Get GET /api/v1/agreements?type=user&latest=true
//
//  - type 必填，user | privacy
//  - latest=true (默认) 返回该 type 下最新一条；未传 latest 时返回历史数组
//  - 返回体中仅暴露 version / title / content / effective_at
func (h *AgreementHandler) Get(c *gin.Context) {
	typeRaw := c.Query("type")
	t := entity.AgreementType(typeRaw)
	if !t.IsValid() {
		Fail(c, 40001, "type 参数错误，仅支持 user / privacy")
		return
	}

	// latest 解析：默认 true，仅当显式传入 "false"/"0"/"no" 时返回列表
	latest := true
	if raw := c.Query("latest"); raw != "" {
		if b, err := strconv.ParseBool(raw); err == nil {
			latest = b
		} else {
			// 容错：兜底把任意非 false/0/no 视为 true
			switch raw {
			case "false", "0", "no":
				latest = false
			default:
				latest = true
			}
		}
	}

	if latest {
		item, err := h.agreementSvc.GetLatest(c.Request.Context(), t)
		if err != nil {
			h.failAgreementError(c, err)
			return
		}
		Success(c, item)
		return
	}

	limit := 0
	if raw := c.Query("limit"); raw != "" {
		if v, err := strconv.Atoi(raw); err == nil {
			limit = v
		}
	}
	list, err := h.agreementSvc.List(c.Request.Context(), t, limit)
	if err != nil {
		h.failAgreementError(c, err)
		return
	}
	Success(c, gin.H{
		"type":      string(t),
		"agreements": list,
	})
}

// failAgreementError 将服务层错误映射为更友好的状态码
func (h *AgreementHandler) failAgreementError(c *gin.Context, err error) {
	switch err {
	case service.ErrAgreementNotFound:
		Fail(c, 40004, "协议不存在")
	default:
		Fail(c, 50001, err.Error())
	}
}