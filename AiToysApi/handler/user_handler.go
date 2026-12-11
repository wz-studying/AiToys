package handler

import (
	"strconv"
	"strings"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// UserHandler 用户HTTP处理器
type UserHandler struct {
	userSvc *service.UserService
	tokens  *jwt.TokenManager
}

// NewUserHandler 创建用户Handler
func NewUserHandler(userSvc *service.UserService) *UserHandler {
	return &UserHandler{userSvc: userSvc}
}

// NewUserHandlerWithTokens 创建带令牌管理器的用户Handler。
//
// 传入 tokens 时，登录接口会签发 JWT；为 nil 时登录接口只返回用户信息。
func NewUserHandlerWithTokens(userSvc *service.UserService, tokens *jwt.TokenManager) *UserHandler {
	return &UserHandler{userSvc: userSvc, tokens: tokens}
}

// RegisterUser 用户注册
func (h *UserHandler) RegisterUser(c *gin.Context) {
	var req service.UserRegisterReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	user, err := h.userSvc.Register(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, user)
}

// Login 用户登录
func (h *UserHandler) Login(c *gin.Context) {
	var req struct {
		Username string `json:"username" binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	user, err := h.userSvc.Login(c.Request.Context(), req.Username, req.Password)
	if err != nil {
		Fail(c, 50002, err.Error())
		return
	}

	// 签发 JWT（未配置令牌管理器时只返回用户信息）
	data := map[string]any{"user": user}
	if h.tokens != nil {
		access, refresh, err := h.tokens.GeneratePair(user.ID)
		if err != nil {
			Fail(c, 50001, "签发令牌失败: "+err.Error())
			return
		}
		data["token"] = access
		data["refreshToken"] = refresh
		data["expiresIn"] = int64(h.tokens.AccessTTL().Seconds())
		data["refreshExpiresIn"] = int64(h.tokens.RefreshTTL().Seconds())
	}

	Success(c, data)
}

// RefreshToken 用刷新令牌换取新的访问令牌
func (h *UserHandler) RefreshToken(c *gin.Context) {
	if h.tokens == nil {
		Fail(c, 50001, "令牌功能未启用")
		return
	}

	var req struct {
		RefreshToken string `json:"refreshToken" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	// 校验刷新令牌（必须是 refresh 类型）
	claims, err := h.tokens.ParseRefresh(req.RefreshToken)
	if err != nil {
		Fail(c, 40003, "刷新令牌无效: "+err.Error())
		return
	}

	// 签发新的访问令牌 + 新的刷新令牌（旧刷新令牌立即吊销，防止重放）
	access, refresh, err := h.tokens.GeneratePair(claims.UserID())
	if err != nil {
		Fail(c, 50001, "签发令牌失败: "+err.Error())
		return
	}

	// 吊销旧的刷新令牌
	if err := h.tokens.Revoke(req.RefreshToken); err != nil {
		// 吊销失败不阻断刷新流程（访问令牌已签发成功）
		c.Error(err) //nolint:errcheck // 交由 Gin 错误日志记录
	}

	Success(c, map[string]any{
		"token":           access,
		"refreshToken":    refresh,
		"expiresIn":       int64(h.tokens.AccessTTL().Seconds()),
		"refreshExpiresIn": int64(h.tokens.RefreshTTL().Seconds()),
	})
}

// Logout 登出 —— 吊销当前令牌
func (h *UserHandler) Logout(c *gin.Context) {
	if h.tokens == nil {
		Success(c, gin.H{"message": "已登出"})
		return
	}

	token := bearerToken(c)
	if token == "" {
		Fail(c, 40001, "缺少认证令牌")
		return
	}

	if err := h.tokens.Revoke(token); err != nil {
		Fail(c, 40003, "吊销令牌失败: "+err.Error())
		return
	}

	Success(c, gin.H{"message": "已登出"})
}

// bearerToken 从 Authorization 头提取 Bearer 令牌。
func bearerToken(c *gin.Context) string {
	auth := strings.TrimSpace(c.GetHeader("Authorization"))
	if auth == "" {
		return ""
	}
	raw, found := strings.CutPrefix(auth, "Bearer ")
	if !found {
		return ""
	}
	return strings.TrimSpace(raw)
}

// GetUser 获取用户
func (h *UserHandler) GetUser(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	user, err := h.userSvc.GetUser(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "用户不存在")
		return
	}

	Success(c, user)
}

// UpdateUser 更新用户
func (h *UserHandler) UpdateUser(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req service.UserUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	operatorID := GetOperatorID(c)
	req.OperatorID = &operatorID

	if err := h.userSvc.UpdateUser(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// ChangePassword 修改密码
func (h *UserHandler) ChangePassword(c *gin.Context) {
	var req struct {
		OldPassword string `json:"oldPassword" binding:"required"`
		NewPassword string `json:"newPassword" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	// 优先使用 URL 中的用户ID，否则使用上下文的操作人ID
	userID, ok := parseIDParam(c)
	if !ok || userID == 0 {
		userID = GetOperatorID(c)
		if userID == 0 {
			Fail(c, 40003, "未登录")
			return
		}
	}

	if err := h.userSvc.ChangePassword(c.Request.Context(), userID, req.OldPassword, req.NewPassword); err != nil {
		Fail(c, 50005, err.Error())
		return
	}

	Success(c, nil)
}

// UpdateUserStatus 更新用户状态
func (h *UserHandler) UpdateUserStatus(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req struct {
		Status int `json:"status" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.userSvc.UpdateStatus(c.Request.Context(), id, entity.UserStatus(req.Status), operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// DeleteUser 删除用户
func (h *UserHandler) DeleteUser(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.userSvc.DeleteUser(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// ListUsers 用户列表
func (h *UserHandler) ListUsers(c *gin.Context) {
	var req service.UserListReq
	if err := c.ShouldBindQuery(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	if req.Limit <= 0 {
		req.Limit = 20
	}
	if req.Limit > 200 {
		req.Limit = 200
	}

	resp, err := h.userSvc.ListUsers(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, ListResp{
		List:  resp.List,
		Total: resp.Total,
	})
}

// parseIDParam 解析路径中的ID参数
func parseIDParam(c *gin.Context) (int64, bool) {
	idStr := c.Param("id")
	if idStr == "" {
		Fail(c, 40001, "缺少ID参数")
		return 0, false
	}
	id, err := strconv.ParseInt(idStr, 10, 64)
	if err != nil {
		Fail(c, 40001, "ID格式错误")
		return 0, false
	}
	return id, true
}
