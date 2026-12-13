package service

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/manage/config"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"

	"golang.org/x/crypto/bcrypt"
)

// UserService 用户业务逻辑
type UserService struct {
	userRepo *repository.UserRepository
}

// 登录失败锁定策略由 limits 配置提供。
func maxLoginAttempts() int {
	return config.GetConfigManager().LimitsConfig.MaxLoginAttempts
}

func loginLockDuration() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.LoginLockMinutes) * time.Minute
}

// NewUserService 创建用户Service实例
func NewUserService(userRepo *repository.UserRepository) *UserService {
	return &UserService{userRepo: userRepo}
}

// Register 用户注册
func (s *UserService) Register(ctx context.Context, req *UserRegisterReq) (*entity.UserDOEntity, error) {
	if req.Username == "" {
		return nil, ValidationErrorf("用户名不能为空")
	}
	if req.Password == "" {
		return nil, ValidationErrorf("密码不能为空")
	}
	if len(req.Password) < 6 {
		return nil, ValidationErrorf("密码长度不能小于6位")
	}

	exists, err := s.userRepo.ExistsUsername(ctx, req.Username, nil)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, ValidationErrorf("用户名已存在")
	}

	if req.Email != nil && *req.Email != "" {
		exists, err = s.userRepo.ExistsEmail(ctx, *req.Email, nil)
		if err != nil {
			return nil, err
		}
		if exists {
			return nil, ValidationErrorf("邮箱已被注册")
		}
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	user := &entity.UserDOEntity{
		Username:      req.Username,
		Password:      string(hashedPassword),
		Email:         req.Email,
		Nickname:      req.Nickname,
		Phone:         req.Phone,
		EmailVerified: entity.EmailUnverified,
		Status:        entity.UserStatusNormal,
	}

	if err := s.userRepo.Create(ctx, user); err != nil {
		return nil, err
	}

	return user, nil
}

// Login 用户登录
func (s *UserService) Login(ctx context.Context, username, password string) (*entity.UserDOEntity, error) {
	user, err := s.userRepo.GetByUsername(ctx, username)
	if err != nil {
		return nil, errors.New("用户名或密码错误")
	}

	if user.Status == entity.UserStatusFrozen {
		return nil, errors.New("账号已永久冻结")
	}
	if user.Status == entity.UserStatusCancelled {
		return nil, errors.New("账号已注销")
	}

	// 连续失败锁定：锁定期间直接拒绝，不再校验密码
	if user.LockUntil != nil && time.Now().Before(*user.LockUntil) {
		return nil, errors.New("账号已锁定，请稍后再试")
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(password)); err != nil {
		_ = s.userRepo.IncrementLoginAttempts(ctx, user.ID)
		if user.LoginAttempts+1 >= maxLoginAttempts() {
			_ = s.userRepo.SetLockUntil(ctx, user.ID, time.Now().Add(loginLockDuration()))
		}
		return nil, errors.New("用户名或密码错误")
	}

	_ = s.userRepo.UpdateLoginInfo(ctx, user.ID, now(), nil)

	return user, nil
}

// GetUser 获取用户信息
func (s *UserService) GetUser(ctx context.Context, id int64) (*entity.UserDOEntity, error) {
	return s.userRepo.GetByID(ctx, id)
}

// UpdateUser 更新用户信息
func (s *UserService) UpdateUser(ctx context.Context, req *UserUpdateReq) error {
	if req.OperatorID == nil || *req.OperatorID != req.ID {
		return ErrForbidden
	}
	user, err := s.userRepo.GetByID(ctx, req.ID)
	if err != nil {
		return ErrNotFound
	}

	if req.Nickname != nil {
		user.Nickname = req.Nickname
	}
	if req.Avatar != nil {
		user.Avatar = req.Avatar
	}
	if req.Phone != nil {
		user.Phone = req.Phone
	}
	if req.Email != nil {
		exists, _ := s.userRepo.ExistsEmail(ctx, *req.Email, &req.ID)
		if exists {
			return ValidationErrorf("邮箱已被使用")
		}
		user.Email = req.Email
		user.EmailVerified = entity.EmailUnverified
	}

	user.UpdatedBy = req.OperatorID
	return s.userRepo.Update(ctx, user)
}

// ChangePassword 修改密码
func (s *UserService) ChangePassword(ctx context.Context, userID int64, oldPassword, newPassword string) error {
	user, err := s.userRepo.GetByID(ctx, userID)
	if err != nil {
		return ErrNotFound
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(oldPassword)); err != nil {
		return ValidationErrorf("原密码错误")
	}

	if len(newPassword) < 6 {
		return ValidationErrorf("新密码长度不能小于6位")
	}

	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	user.Password = string(hashedPassword)
	user.UpdatedBy = &userID
	return s.userRepo.Update(ctx, user)
}

// UpdateStatus 更新用户状态
func (s *UserService) UpdateStatus(ctx context.Context, userID int64, status entity.UserStatus, operatorID int64) error {
	if operatorID != userID {
		return ErrForbidden
	}
	user, err := s.userRepo.GetByID(ctx, userID)
	if err != nil {
		return ErrNotFound
	}

	if user.Status == status {
		return nil
	}

	return s.userRepo.UpdateStatus(ctx, userID, status, &operatorID)
}

// DeleteUser 删除用户
func (s *UserService) DeleteUser(ctx context.Context, userID, operatorID int64) error {
	if operatorID != userID {
		return ErrForbidden
	}
	_, err := s.userRepo.GetByID(ctx, userID)
	if err != nil {
		return errors.New("用户不存在")
	}
	return s.userRepo.Delete(ctx, userID, &operatorID)
}

// ListUsers 用户列表
func (s *UserService) ListUsers(ctx context.Context, req *UserListReq) (*UserListResp, error) {
	query := &repository.UserListQuery{
		Username:  req.Username,
		Email:     req.Email,
		Nickname:  req.Nickname,
		Status:    req.Status,
		Offset:    req.Offset,
		Limit:     req.Limit,
		OrderBy:   req.OrderBy,
		OrderDesc: req.OrderDesc,
	}

	users, total, err := s.userRepo.List(ctx, query)
	if err != nil {
		return nil, err
	}

	return &UserListResp{
		List:  users,
		Total: total,
	}, nil
}

// now 当前时间辅助函数
func now() time.Time {
	return time.Now()
}

// UserRegisterReq 用户注册请求
type UserRegisterReq struct {
	Username string  `json:"username" binding:"required"`
	Password string  `json:"password" binding:"required"`
	Email    *string `json:"email"`
	Nickname *string `json:"nickname"`
	Phone    *string `json:"phone"`
}

// UserUpdateReq 用户更新请求
type UserUpdateReq struct {
	ID         int64
	Email      *string
	Nickname   *string
	Avatar     *string
	Phone      *string
	OperatorID *int64
}

// UserListReq 用户列表请求
type UserListReq struct {
	Username  string
	Email     string
	Nickname  string
	Status    *entity.UserStatus
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}

// UserListResp 用户列表响应
type UserListResp struct {
	List  []*entity.UserDOEntity
	Total int64
}
