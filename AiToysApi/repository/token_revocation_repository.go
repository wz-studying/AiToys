package repository

import (
	"time"

	"gorm.io/gorm"
)

// TokenRevocationRepository 令牌吊销记录，多实例共享同一黑名单。
type TokenRevocationRepository struct {
	db *gorm.DB
}

// NewTokenRevocationRepository 创建吊销记录仓储。
func NewTokenRevocationRepository(db *gorm.DB) *TokenRevocationRepository {
	return &TokenRevocationRepository{db: db}
}

// Revoke 写入吊销记录，重复吊销覆盖过期时间。
func (r *TokenRevocationRepository) Revoke(tokenID string, expiresAt time.Time) error {
	return r.db.Exec(`INSERT INTO token_revocation (token_id, expires_at) VALUES (?, ?)
		ON CONFLICT (token_id) DO UPDATE SET expires_at = EXCLUDED.expires_at`,
		tokenID, expiresAt).Error
}

// IsRevoked 查询令牌是否仍在吊销有效期。
func (r *TokenRevocationRepository) IsRevoked(tokenID string) (bool, error) {
	var count int64
	err := r.db.Raw(`SELECT count(*) FROM token_revocation WHERE token_id = ? AND expires_at > ?`,
		tokenID, time.Now()).Scan(&count).Error
	return count > 0, err
}

// Cleanup 删除已过期记录，返回删除条数。
func (r *TokenRevocationRepository) Cleanup() (int, error) {
	res := r.db.Exec(`DELETE FROM token_revocation WHERE expires_at <= ?`, time.Now())
	if res.Error != nil {
		return 0, res.Error
	}
	return int(res.RowsAffected), nil
}
