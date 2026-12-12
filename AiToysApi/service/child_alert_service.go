package service

import (
	"context"
	"errors"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// ChildAlertService 儿童预警业务逻辑
type ChildAlertService struct {
	alertRepo *repository.ChildAlertRepository
}

// NewChildAlertService 创建预警Service实例
func NewChildAlertService(alertRepo *repository.ChildAlertRepository) *ChildAlertService {
	return &ChildAlertService{alertRepo: alertRepo}
}

// CreateAlert 创建预警
func (s *ChildAlertService) CreateAlert(ctx context.Context, req *AlertCreateReq) (*entity.ChildAlertDOEntity, error) {
	if req.ChildID <= 0 {
		return nil, errors.New("儿童ID不能为空")
	}
	if req.DeviceID <= 0 {
		return nil, errors.New("设备ID不能为空")
	}
	if req.AlertType == "" {
		return nil, errors.New("预警类型不能为空")
	}
	if req.AlertTitle == "" {
		return nil, errors.New("预警标题不能为空")
	}
	if req.AlertContent == "" {
		return nil, errors.New("预警内容不能为空")
	}

	alert := &entity.ChildAlertDOEntity{
		ChildID:      req.ChildID,
		DeviceID:     req.DeviceID,
		AlertType:    req.AlertType,
		AlertLevel:   req.AlertLevel,
		AlertTitle:   req.AlertTitle,
		AlertContent: req.AlertContent,
		AlertData:    req.AlertData,
	}
	alert.CreatedBy = &req.OperatorID

	if err := s.alertRepo.Create(ctx, alert); err != nil {
		return nil, err
	}

	return alert, nil
}

// GetAlert 获取预警
func (s *ChildAlertService) GetAlert(ctx context.Context, id int64) (*entity.ChildAlertDOEntity, error) {
	return s.alertRepo.GetByID(ctx, id)
}

// GetChildAlerts 获取儿童预警列表
func (s *ChildAlertService) GetChildAlerts(ctx context.Context, childID int64, limit int) ([]*entity.ChildAlertDOEntity, error) {
	return s.alertRepo.GetByChildID(ctx, childID, limit)
}

// GetUnreadAlerts 获取未读预警
func (s *ChildAlertService) GetUnreadAlerts(ctx context.Context, childID int64) ([]*entity.ChildAlertDOEntity, error) {
	return s.alertRepo.GetUnreadByChildID(ctx, childID)
}

// UpdateAlert 更新预警
func (s *ChildAlertService) UpdateAlert(ctx context.Context, req *AlertUpdateReq) error {
	alert, err := s.alertRepo.GetByID(ctx, req.ID)
	if err != nil {
		return errors.New("预警记录不存在")
	}

	if req.AlertLevel != nil {
		alert.AlertLevel = *req.AlertLevel
	}
	if req.AlertTitle != nil {
		alert.AlertTitle = *req.AlertTitle
	}
	if req.AlertContent != nil {
		alert.AlertContent = *req.AlertContent
	}
	if req.AlertData != nil {
		alert.AlertData = req.AlertData
	}

	alert.UpdatedBy = &req.OperatorID
	return s.alertRepo.Update(ctx, alert)
}

// MarkAsRead 标记已读
func (s *ChildAlertService) MarkAsRead(ctx context.Context, id int64) error {
	_, err := s.alertRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("预警记录不存在")
	}
	return s.alertRepo.MarkAsRead(ctx, id)
}

// MarkAsHandled 标记已处理
func (s *ChildAlertService) MarkAsHandled(ctx context.Context, id, handlerID int64, remark string) error {
	_, err := s.alertRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("预警记录不存在")
	}
	return s.alertRepo.MarkAsHandled(ctx, id, handlerID, remark)
}

// DeleteAlert 删除预警
func (s *ChildAlertService) DeleteAlert(ctx context.Context, id, operatorID int64) error {
	_, err := s.alertRepo.GetByID(ctx, id)
	if err != nil {
		return errors.New("预警记录不存在")
	}
	return s.alertRepo.Delete(ctx, id, &operatorID)
}

// ListAlerts 预警列表
func (s *ChildAlertService) ListAlerts(ctx context.Context, req *AlertListReq) (*AlertListResp, error) {
	query := &repository.ChildAlertListQuery{
		ChildID:    req.ChildID,
		DeviceID:   req.DeviceID,
		AlertType:  req.AlertType,
		AlertLevel: req.AlertLevel,
		IsRead:     req.IsRead,
		IsHandled:  req.IsHandled,
		Offset:     req.Offset,
		Limit:      req.Limit,
		OrderBy:    req.OrderBy,
		OrderDesc:  req.OrderDesc,
	}

	alerts, total, err := s.alertRepo.List(ctx, query)
	if err != nil {
		return nil, err
	}

	return &AlertListResp{
		List:  alerts,
		Total: total,
	}, nil
}

// CountUnreadAlerts 统计未读数量
func (s *ChildAlertService) CountUnreadAlerts(ctx context.Context, childID int64) (int64, error) {
	return s.alertRepo.CountUnread(ctx, childID)
}

// AlertCreateReq 预警创建请求
type AlertCreateReq struct {
	ChildID      int64             `json:"childId" binding:"required"`
	DeviceID     int64             `json:"deviceId" binding:"required"`
	AlertType    entity.AlertType  `json:"alertType" binding:"required"`
	AlertLevel   entity.AlertLevel `json:"alertLevel"`
	AlertTitle   string            `json:"alertTitle" binding:"required"`
	AlertContent string            `json:"alertContent" binding:"required"`
	AlertData    entity.JSONB      `json:"alertData"`
	OperatorID   int64             `json:"-"`
}

// AlertUpdateReq 预警更新请求
type AlertUpdateReq struct {
	ID           int64
	AlertLevel   *entity.AlertLevel
	AlertTitle   *string
	AlertContent *string
	AlertData    entity.JSONB
	OperatorID   int64
}

// AlertListReq 预警列表请求
type AlertListReq struct {
	ChildID    *int64
	DeviceID   *int64
	AlertType  string
	AlertLevel *entity.AlertLevel
	IsRead     *bool
	IsHandled  *bool
	Offset     int
	Limit      int
	OrderBy    string
	OrderDesc  bool
}

// AlertListResp 预警列表响应
type AlertListResp struct {
	List  []*entity.ChildAlertDOEntity
	Total int64
}
