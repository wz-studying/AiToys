package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// UserRepository 用户表数据库操作
type UserRepository struct {
	db *gorm.DB
}

// NewUserRepository 创建用户Repository实例
func NewUserRepository(db *gorm.DB) *UserRepository {
	return &UserRepository{db: db}
}

// Create 创建用户
func (r *UserRepository) Create(ctx context.Context, user *entity.UserDOEntity) error {
	now := time.Now()
	user.CreatedAt = now
	user.UpdatedAt = now

	// 兼容老库 email 字段被设置为 NOT NULL 的情况：email 为空时不写入该列
	if user.Email != nil && *user.Email == "" {
		user.Email = nil
	}

	return r.db.WithContext(ctx).Omit("").Create(user).Error
}

// GetByID 根据ID查询用户
func (r *UserRepository) GetByID(ctx context.Context, id int64) (*entity.UserDOEntity, error) {
	var user entity.UserDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetByUsername 根据用户名查询用户
func (r *UserRepository) GetByUsername(ctx context.Context, username string) (*entity.UserDOEntity, error) {
	var user entity.UserDOEntity
	err := r.db.WithContext(ctx).
		Where("username = ? AND deleted_at IS NULL", username).
		First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetByEmail 根据邮箱查询用户
func (r *UserRepository) GetByEmail(ctx context.Context, email string) (*entity.UserDOEntity, error) {
	var user entity.UserDOEntity
	err := r.db.WithContext(ctx).
		Where("email = ? AND deleted_at IS NULL", email).
		First(&user).Error
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// Update 更新用户
func (r *UserRepository) Update(ctx context.Context, user *entity.UserDOEntity) error {
	user.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", user.ID).
		Updates(user).Error
}

// UpdateStatus 更新用户状态
func (r *UserRepository) UpdateStatus(ctx context.Context, id int64, status entity.UserStatus, operatorID *int64) error {
	updates := map[string]interface{}{
		"status":     status,
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// UpdateLoginInfo 更新登录信息
func (r *UserRepository) UpdateLoginInfo(ctx context.Context, id int64, loginTime time.Time, operatorID *int64) error {
	updates := map[string]interface{}{
		"last_login_at":  loginTime,
		"login_attempts": 0,
		"updated_at":     time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// IncrementLoginAttempts 增加登录失败次数
func (r *UserRepository) IncrementLoginAttempts(ctx context.Context, id int64) error {
	return r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		UpdateColumn("login_attempts", gorm.Expr("login_attempts + ?", 1)).
		Error
}

// SetLockUntil 设置锁定时间
func (r *UserRepository) SetLockUntil(ctx context.Context, id int64, lockUntil time.Time) error {
	return r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(map[string]interface{}{
			"lock_until": lockUntil,
			"updated_at": time.Now(),
		}).Error
}

// Delete 软删除用户
func (r *UserRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// List 用户列表查询
func (r *UserRepository) List(ctx context.Context, query *UserListQuery) ([]*entity.UserDOEntity, int64, error) {
	var users []*entity.UserDOEntity
	var total int64

	db := r.db.WithContext(ctx).Model(&entity.UserDOEntity{}).
		Where("deleted_at IS NULL")

	if query != nil {
		if query.Username != "" {
			db = db.Where("username LIKE ?", "%"+query.Username+"%")
		}
		if query.Email != "" {
			db = db.Where("email LIKE ?", "%"+query.Email+"%")
		}
		if query.Nickname != "" {
			db = db.Where("nickname LIKE ?", "%"+query.Nickname+"%")
		}
		if query.Status != nil {
			db = db.Where("status = ?", *query.Status)
		}
	}

	err := db.Count(&total).Error
	if err != nil {
		return nil, 0, err
	}

	if query != nil && query.Offset > 0 {
		db = db.Offset(query.Offset)
	}
	if query != nil && query.Limit > 0 {
		db = db.Limit(query.Limit)
	} else {
		db = db.Limit(20)
	}

	if query != nil && query.OrderBy != "" {
		order := "created_at DESC"
		if query.OrderDesc {
			order = query.OrderBy + " DESC"
		} else {
			order = query.OrderBy + " ASC"
		}
		db = db.Order(order)
	} else {
		db = db.Order("created_at DESC")
	}

	err = db.Find(&users).Error
	if err != nil {
		return nil, 0, err
	}

	return users, total, nil
}

// CountByStatus 根据状态统计用户数量
func (r *UserRepository) CountByStatus(ctx context.Context, status entity.UserStatus) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("status = ? AND deleted_at IS NULL", status).
		Count(&count).Error
	return count, err
}

// ExistsUsername 检查用户名是否存在
func (r *UserRepository) ExistsUsername(ctx context.Context, username string, excludeID *int64) (bool, error) {
	var count int64
	query := r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("username = ? AND deleted_at IS NULL", username)

	if excludeID != nil {
		query = query.Where("id != ?", *excludeID)
	}

	err := query.Count(&count).Error
	return count > 0, err
}

// ExistsEmail 检查邮箱是否存在
func (r *UserRepository) ExistsEmail(ctx context.Context, email string, excludeID *int64) (bool, error) {
	var count int64
	query := r.db.WithContext(ctx).
		Model(&entity.UserDOEntity{}).
		Where("email = ? AND deleted_at IS NULL", email)

	if excludeID != nil {
		query = query.Where("id != ?", *excludeID)
	}

	err := query.Count(&count).Error
	return count > 0, err
}

// UserListQuery 用户列表查询条件
type UserListQuery struct {
	Username  string
	Email     string
	Nickname  string
	Status    *entity.UserStatus
	Offset    int
	Limit     int
	OrderBy   string
	OrderDesc bool
}
