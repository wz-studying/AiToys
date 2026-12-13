package handler

import (
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// TokenWalletHandler Token 钱包与充值 HTTP 处理器
type TokenWalletHandler struct {
	walletSvc *service.TokenWalletService
}

// NewTokenWalletHandler 创建 Token 钱包 Handler
func NewTokenWalletHandler(walletSvc *service.TokenWalletService) *TokenWalletHandler {
	return &TokenWalletHandler{walletSvc: walletSvc}
}

// ListPackages 获取充值套餐（GET /token/packages）
func (h *TokenWalletHandler) ListPackages(c *gin.Context) {
	Success(c, gin.H{"list": h.walletSvc.ListPackages()})
}

// GetBalance 获取钱包余额（GET /token/balance）
func (h *TokenWalletHandler) GetBalance(c *gin.Context) {
	userID := GetOperatorID(c)
	wallet, err := h.walletSvc.GetBalance(c.Request.Context(), userID)
	if err != nil {
		failService(c, err)
		return
	}
	Success(c, wallet)
}

// CreateOrder 创建充值订单（POST /token/orders）
func (h *TokenWalletHandler) CreateOrder(c *gin.Context) {
	var req struct {
		PackageID string `json:"packageId" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	order, err := h.walletSvc.CreateOrder(c.Request.Context(), GetOperatorID(c), req.PackageID)
	if err != nil {
		failService(c, err)
		return
	}
	Success(c, order)
}

// ConfirmOrder 支付确认（POST /token/orders/:orderNo/confirm）
func (h *TokenWalletHandler) ConfirmOrder(c *gin.Context) {
	orderNo := c.Param("orderNo")
	order, err := h.walletSvc.ConfirmOrder(c.Request.Context(), GetOperatorID(c), orderNo)
	if err != nil {
		failService(c, err)
		return
	}
	Success(c, order)
}

// ListOrders 获取充值订单（GET /token/orders）
func (h *TokenWalletHandler) ListOrders(c *gin.Context) {
	limit := parseLimit(c, 20)
	orders, err := h.walletSvc.ListOrders(c.Request.Context(), GetOperatorID(c), limit)
	if err != nil {
		failService(c, err)
		return
	}
	Success(c, gin.H{"list": orders})
}

// Spend 扣减 Token（POST /token/spend）
func (h *TokenWalletHandler) Spend(c *gin.Context) {
	var req struct {
		Tokens int    `json:"tokens" binding:"required"`
		Reason string `json:"reason"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	wallet, err := h.walletSvc.Spend(c.Request.Context(), GetOperatorID(c), req.Tokens)
	if err != nil {
		failService(c, err)
		return
	}
	Success(c, wallet)
}
