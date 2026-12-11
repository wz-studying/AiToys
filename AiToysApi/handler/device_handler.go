package handler

import (
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// DeviceHandler 设备HTTP处理器
type DeviceHandler struct {
	deviceSvc *service.DeviceService
}

// NewDeviceHandler 创建设备Handler
func NewDeviceHandler(deviceSvc *service.DeviceService) *DeviceHandler {
	return &DeviceHandler{deviceSvc: deviceSvc}
}

// RegisterDevice 注册设备
func (h *DeviceHandler) RegisterDevice(c *gin.Context) {
	var req service.DeviceRegisterReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	device, err := h.deviceSvc.RegisterDevice(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, device)
}

func (h *DeviceHandler) requireDeviceOwner(c *gin.Context, deviceID int64) bool {
	device, err := h.deviceSvc.GetDevice(c.Request.Context(), deviceID)
	if err != nil {
		Fail(c, 50004, "设备不存在")
		return false
	}
	if device.UserID == nil {
		Fail(c, 50004, "设备不存在")
		return false
	}
	return requireOwner(c, *device.UserID)
}

// GetDevice 获取设备
func (h *DeviceHandler) GetDevice(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	if !h.requireDeviceOwner(c, id) {
		return
	}

	device, err := h.deviceSvc.GetDevice(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "设备不存在")
		return
	}

	Success(c, device)
}

// GetDeviceBySN 根据序列号获取设备
func (h *DeviceHandler) GetDeviceBySN(c *gin.Context) {
	sn := c.Param("sn")
	if sn == "" {
		Fail(c, 40001, "缺少设备序列号")
		return
	}

	device, err := h.deviceSvc.GetDeviceBySN(c.Request.Context(), sn)
	if err != nil {
		Fail(c, 50004, "设备不存在")
		return
	}

	Success(c, device)
}

// UpdateDevice 更新设备
func (h *DeviceHandler) UpdateDevice(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	if !h.requireDeviceOwner(c, id) {
		return
	}

	var req service.DeviceUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	req.OperatorID = GetOperatorID(c)

	if err := h.deviceSvc.UpdateDevice(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// BindDevice 绑定设备
func (h *DeviceHandler) BindDevice(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req struct {
		UserID  int64 `json:"userId" binding:"required"`
		ChildID int64 `json:"childId" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	// 只能把设备绑定到自己名下
	if !requireSelf(c, req.UserID) {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.deviceSvc.BindDevice(c.Request.Context(), id, req.UserID, req.ChildID, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// UnbindDevice 解绑设备
func (h *DeviceHandler) UnbindDevice(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	if !h.requireDeviceOwner(c, id) {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.deviceSvc.UnbindDevice(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// DeleteDevice 删除设备
func (h *DeviceHandler) DeleteDevice(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	if !h.requireDeviceOwner(c, id) {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.deviceSvc.DeleteDevice(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// ListDevices 设备列表
func (h *DeviceHandler) ListDevices(c *gin.Context) {
	var req service.DeviceListReq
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

	resp, err := h.deviceSvc.ListDevices(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, ListResp{
		List:  resp.List,
		Total: resp.Total,
	})
}

// GetUserDevices 获取用户的设备
func (h *DeviceHandler) GetUserDevices(c *gin.Context) {
	userID, ok := parseIDParam(c)
	if !ok {
		return
	}
	if !requireSelf(c, userID) {
		return
	}

	devices, err := h.deviceSvc.GetUserDevices(c.Request.Context(), userID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, devices)
}

// UpdateMode 更新设备模式
func (h *DeviceHandler) UpdateMode(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	if !h.requireDeviceOwner(c, id) {
		return
	}

	var req struct {
		Mode int `json:"mode" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.deviceSvc.UpdateMode(c.Request.Context(), id, req.Mode, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// UpdateVisionSettings 更新视觉设置
func (h *DeviceHandler) UpdateVisionSettings(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}
	if !h.requireDeviceOwner(c, id) {
		return
	}

	var req service.VisionSettingsReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.deviceSvc.UpdateVisionSettings(c.Request.Context(), id, &req, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// UpdateBattery 更新设备电量（由设备端或 App 调用）
func (h *DeviceHandler) UpdateBattery(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req struct {
		Battery int `json:"battery" binding:"required,min=0,max=100"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.deviceSvc.UpdateBattery(c.Request.Context(), id, req.Battery, &operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// UpdateOnlineStatus 更新设备在线状态（由设备端或 App 调用）
func (h *DeviceHandler) UpdateOnlineStatus(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req struct {
		IsOnline int `json:"isOnline" binding:"required,min=0,max=1"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	status := entity.DeviceOnlineStatus(req.IsOnline)
	if err := h.deviceSvc.UpdateOnlineStatus(c.Request.Context(), id, status); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// UpdateActivity 更新设备当前动作（由设备端上报）
func (h *DeviceHandler) UpdateActivity(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req struct {
		Activity string `json:"activity" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	if err := h.deviceSvc.UpdateActivity(c.Request.Context(), id, req.Activity); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}
