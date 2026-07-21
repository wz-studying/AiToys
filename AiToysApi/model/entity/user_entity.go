package entity

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"
)

// UserStatus 用户账号状态枚举
type UserStatus int

const (
	UserStatusNormal     UserStatus = 1 // 正常
	UserStatusTempBanned UserStatus = 2 // 临时封禁
	UserStatusFrozen     UserStatus = 3 // 永久冻结
	UserStatusPending    UserStatus = 4 // 待激活
	UserStatusCancelled  UserStatus = 5 // 已注销
	UserStatusLocked     UserStatus = 6 // 安全锁定
)

func (s UserStatus) GetByCode(code int) UserStatus {
	return UserStatus(code)
}

func (s UserStatus) Desc() string {
	switch s {
	case UserStatusNormal:
		return "正常"
	case UserStatusTempBanned:
		return "临时封禁"
	case UserStatusFrozen:
		return "永久冻结"
	case UserStatusPending:
		return "待激活"
	case UserStatusCancelled:
		return "已注销"
	case UserStatusLocked:
		return "安全锁定"
	default:
		return "未知"
	}
}

// EmailVerifiedStatus 邮箱验证状态枚举
type EmailVerifiedStatus int

const (
	EmailUnverified EmailVerifiedStatus = 0 // 未验证
	EmailVerified   EmailVerifiedStatus = 1 // 已验证
	EmailVerifying  EmailVerifiedStatus = 2 // 验证中
	EmailExpired    EmailVerifiedStatus = 3 // 验证过期
	EmailFailed     EmailVerifiedStatus = 4 // 验证失败
	EmailReVerify   EmailVerifiedStatus = 5 // 待重新验证
)

func (s EmailVerifiedStatus) GetByCode(code int) EmailVerifiedStatus {
	return EmailVerifiedStatus(code)
}

func (s EmailVerifiedStatus) Desc() string {
	switch s {
	case EmailUnverified:
		return "未验证"
	case EmailVerified:
		return "已验证"
	case EmailVerifying:
		return "验证中"
	case EmailExpired:
		return "验证过期"
	case EmailFailed:
		return "验证失败"
	case EmailReVerify:
		return "待重新验证"
	default:
		return "未知"
	}
}

// JSONB JSONB类型用于存储任意JSON数据
type JSONB map[string]interface{}

func (j JSONB) Value() (driver.Value, error) {
	if j == nil {
		return nil, nil
	}
	return json.Marshal(j)
}

func (j *JSONB) Scan(value interface{}) error {
	if value == nil {
		*j = nil
		return nil
	}
	bytes, ok := value.([]byte)
	if !ok {
		return errors.New("type assertion to []byte failed")
	}
	return json.Unmarshal(bytes, j)
}

// UserDOEntity 家长账号表
type UserDOEntity struct {
	ID            int64               `json:"id" gorm:"primaryKey;autoIncrement"`
	Username      string              `json:"username" gorm:"column:username;size:50;not null"`
	Email         *string             `json:"email" gorm:"column:email;size:100"`
	Password      string              `json:"-" gorm:"column:password;size:255;not null"`
	Nickname      *string             `json:"nickname" gorm:"column:nickname;size:50"`
	Avatar        *string             `json:"avatar" gorm:"column:avatar;size:255"`
	Phone         *string             `json:"phone" gorm:"column:phone;size:20"`
	EmailVerified EmailVerifiedStatus `json:"emailVerified" gorm:"column:email_verified;default:0"`
	Status        UserStatus          `json:"status" gorm:"column:status;default:1;not null"`
	LoginAttempts int                 `json:"loginAttempts" gorm:"column:login_attempts;default:0"`
	LockUntil     *time.Time          `json:"lockUntil" gorm:"column:lock_until"`
	LastLoginAt   *time.Time          `json:"lastLoginAt" gorm:"column:last_login_at"`
	ExtData       JSONB               `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt     time.Time           `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	CreatedBy     *int64              `json:"createdBy" gorm:"column:created_by"`
	UpdatedAt     time.Time           `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy     *int64              `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt     *time.Time          `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (UserDOEntity) TableName() string {
	return "users"
}

// StatusPtr 返回状态指针
func (s UserStatus) Ptr() *UserStatus {
	return &s
}

// UserStatusPtr 创建UserStatus指针
func UserStatusPtr(s UserStatus) *UserStatus {
	return &s
}

// ErrUserNotFound 用户不存在错误
var ErrUserNotFound = errors.New("user not found")
