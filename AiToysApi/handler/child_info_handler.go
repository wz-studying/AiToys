package handler

import (
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/service"
	"time"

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

// CreateChildReq 创建儿童请求（handler 接收）
type CreateChildReq struct {
	UserID      int64   `json:"userId"`
	ChildName   string  `json:"childName"`
	BirthDate   *string `json:"birthDate"`
	Gender      *int    `json:"gender"`
	Avatar      *string `json:"avatar"`
	Personality *string `json:"personality"`
}

// parseFlexibleDate 解析多种格式的日期字符串：YYYY-MM-DD / RFC3339 / YYYY/MM/DD
func parseFlexibleDate(s string) (*time.Time, error) {
	if s == "" {
		return nil, nil
	}
	layouts := []string{
		"2006-01-02",
		"2006/01/02",
		time.RFC3339,
		"2006-01-02 15:04:05",
		"2006-01-02T15:04:05",
	}
	var lastErr error
	for _, layout := range layouts {
		if t, err := time.Parse(layout, s); err == nil {
			return &t, nil
		} else {
			lastErr = err
		}
	}
	return nil, lastErr
}

// CreateChild 创建儿童
func (h *ChildInfoHandler) CreateChild(c *gin.Context) {
	var req CreateChildReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	var birthDate *time.Time
	if req.BirthDate != nil && *req.BirthDate != "" {
		t, err := parseFlexibleDate(*req.BirthDate)
		if err != nil {
			Fail(c, 40001, "出生日期格式错误，请使用 YYYY-MM-DD")
			return
		}
		birthDate = t
	}

	userID := req.UserID
	if userID == 0 {
		userID = GetOperatorID(c)
	}
	if userID == 0 {
		Fail(c, 40003, "用户ID不能为空")
		return
	}

	genderPtr := (*entity.ChildGender)(nil)
	if req.Gender != nil {
		g := entity.ChildGender(*req.Gender)
		genderPtr = &g
	}

	createReq := &service.ChildCreateReq{
		UserID:      userID,
		ChildName:   req.ChildName,
		BirthDate:   birthDate,
		Gender:      genderPtr,
		Avatar:      req.Avatar,
		Personality: req.Personality,
		OperatorID:  userID,
	}

	child, err := h.childSvc.CreateChild(c.Request.Context(), createReq)
	if err != nil {
		failService(c, err)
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
	if !requireOwner(c, child.UserID) {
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
	if !requireSelf(c, userID) {
		return
	}

	children, err := h.childSvc.GetUserChildren(c.Request.Context(), userID)
	if err != nil {
		failService(c, err)
		return
	}

	Success(c, children)
}

// UpdateChildReq 更新儿童请求（handler 接收）
type UpdateChildReq struct {
	ChildName   *string `json:"childName"`
	BirthDate   *string `json:"birthDate"`
	Gender      *int    `json:"gender"`
	Avatar      *string `json:"avatar"`
	Personality *string `json:"personality"`
	Status      *int    `json:"status"`
}

// UpdateChild 更新儿童
func (h *ChildInfoHandler) UpdateChild(c *gin.Context) {
	id, ok := parseIDParam(c)
	if !ok {
		return
	}

	var req UpdateChildReq
	if err := c.ShouldBindJSON(&req); err != nil {
		Fail(c, 40001, "参数错误: "+err.Error())
		return
	}

	var birthDate *time.Time
	if req.BirthDate != nil && *req.BirthDate != "" {
		t, err := parseFlexibleDate(*req.BirthDate)
		if err != nil {
			Fail(c, 40001, "出生日期格式错误，请使用 YYYY-MM-DD")
			return
		}
		birthDate = t
	}

	var genderPtr *entity.ChildGender
	if req.Gender != nil {
		g := entity.ChildGender(*req.Gender)
		genderPtr = &g
	}
	var statusPtr *entity.ChildStatus
	if req.Status != nil {
		s := entity.ChildStatus(*req.Status)
		statusPtr = &s
	}

	existing, err := h.childSvc.GetChild(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "儿童不存在")
		return
	}
	if !requireOwner(c, existing.UserID) {
		return
	}

	updateReq := &service.ChildUpdateReq{
		ID:          id,
		ChildName:   req.ChildName,
		BirthDate:   birthDate,
		Gender:      genderPtr,
		Avatar:      req.Avatar,
		Personality: req.Personality,
		Status:      statusPtr,
		OperatorID:  GetOperatorID(c),
	}

	if err := h.childSvc.UpdateChild(c.Request.Context(), updateReq); err != nil {
		failService(c, err)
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

	existing, err := h.childSvc.GetChild(c.Request.Context(), id)
	if err != nil {
		Fail(c, 50004, "儿童不存在")
		return
	}
	if !requireOwner(c, existing.UserID) {
		return
	}

	operatorID := GetOperatorID(c)
	if err := h.childSvc.DeleteChild(c.Request.Context(), id, operatorID); err != nil {
		failService(c, err)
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
		req.Limit = defaultPageSize()
	}
	if req.Limit > listMaxPageSize() {
		req.Limit = listMaxPageSize()
	}
	// 列表只能查本人的儿童，忽略客户端传入的 userId
	operatorID := GetOperatorID(c)
	req.UserID = &operatorID

	if statusStr := c.Query("status"); statusStr != "" {
		var status int
		if _, err := scanInt(statusStr, &status); err == nil {
			s := entity.ChildStatus(status)
			req.Status = &s
		}
	}

	resp, err := h.childSvc.ListChildren(c.Request.Context(), &req)
	if err != nil {
		failService(c, err)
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
