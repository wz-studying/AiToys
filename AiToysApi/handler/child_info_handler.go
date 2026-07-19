package handler

import (
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"

	"github.com/gin-gonic/gin"
)

// ChildInfoHandler 儿童HTTP处理器
type ChildInfoHandler struct {
	childSvc *service.ChildInfoService
}

// NewChildInfoHandler 创建儿童Handler
func NewChildInfoHandler(childSvc *service.ChildInfoService) *ChildInfoHandler {
	return &ChildInfoHandler{childSvc: childSvc}
}

// CreateChild 创建儿童
func (h *ChildInfoHandler) CreateChild(c *gin.Context) {
	var req service.ChildCreateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.OperatorID = GetOperatorID(c)

	child, err := h.childSvc.CreateChild(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, child)
}

// GetChild 获取儿童
func (h *ChildInfoHandler) GetChild(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	child, err := h.childSvc.GetChild(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "儿童不存在")
		return
	}

	Success(c, child)
}

// GetUserChildren 获取家长的所有儿童
func (h *ChildInfoHandler) GetUserChildren(c *gin.Context) {
	userID, ok := parseIDParam(c)
	if !ok {
		return
	}

	children, err := h.childSvc.GetUserChildren(c.Request.Context(), userID)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, children)
}

// UpdateChild 更新儿童
func (h *ChildInfoHandler) UpdateChild(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req service.ChildUpdateReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}
	req.ID = id
	req.OperatorID = GetOperatorID(c)

	if err := h.childSvc.UpdateChild(c.Request.Context(), &req); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// DeleteChild 删除儿童
func (h *ChildInfoHandler) DeleteChild(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.childSvc.DeleteChild(c.Request.Context(), id, operatorID); err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, nil)
}

// ListChildren 儿童列表
func (h *ChildInfoHandler) ListChildren(c *gin.Context) {
	var req service.ChildListReq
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

	if statusStr := c.Query("status"); statusStr != "" {
		var status int
		if _, err := scanInt(statusStr, &status); err == nil {
			s := entity.ChildStatus(status)
			req.Status = &s
		}
	}

	resp, err := h.childSvc.ListChildren(c.Request.Context(), &req)
	if err != nil {
		Fail(c, 50001, err.Error())
		return
	}

	Success(c, ListResp{
		List:  resp.List,
		Total: resp.Total,
	})
}

func scanInt(s string, dst *int) (int, error) {
	var v int
	for _, c := range s {
		if c < '0' || c > '9' {
			return 0, errInvalidIntStr(s)
		}
		v = v*10 + int(c-'0')
	}
	*dst = v
	return len(s), nil
}

func errInvalidIntStr(s string) error {
	return &intErrStr{msg: "invalid int: " + s}
}

type intErrStr struct{ msg string }

func (e *intErrStr) Error() string { return e.msg }