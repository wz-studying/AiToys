package repository

import (
	"context"
	"time"

	"aitoys/aitoysapi/model/entity"

	"gorm.io/gorm"
)

// AchievementRepository 成就表数据库操作
type AchievementRepository struct {
	db *gorm.DB
}

// NewAchievementRepository 创建成就Repository实例
func NewAchievementRepository(db *gorm.DB) *AchievementRepository {
	return &AchievementRepository{db: db}
}

// Create 创建成就
func (r *AchievementRepository) Create(ctx context.Context, achievement *entity.AchievementDOEntity) error {
	now := time.Now()
	achievement.CreatedAt = now
	achievement.UpdatedAt = now
	return r.db.WithContext(ctx).Create(achievement).Error
}

// GetByID 根据ID查询
func (r *AchievementRepository) GetByID(ctx context.Context, id int64) (*entity.AchievementDOEntity, error) {
	var achievement entity.AchievementDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&achievement).Error
	if err != nil {
		return nil, err
	}
	return &achievement, nil
}

// GetAll 获取所有可用成就
func (r *AchievementRepository) GetAll(ctx context.Context) ([]*entity.AchievementDOEntity, error) {
	var achievements []*entity.AchievementDOEntity
	err := r.db.WithContext(ctx).
		Where("status = ? AND deleted_at IS NULL", entity.AchievementStatusEnabled).
		Order("sort_order ASC").
		Find(&achievements).Error
	if err != nil {
		return nil, err
	}
	return achievements, nil
}

// Update 更新
func (r *AchievementRepository) Update(ctx context.Context, achievement *entity.AchievementDOEntity) error {
	achievement.UpdatedAt = time.Now()
	return r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", achievement.ID).
		Updates(achievement).Error
}

// Delete 软删除
func (r *AchievementRepository) Delete(ctx context.Context, id int64, operatorID *int64) error {
	updates := map[string]interface{}{
		"deleted_at": time.Now(),
		"updated_at": time.Now(),
	}
	if operatorID != nil {
		updates["updated_by"] = *operatorID
	}
	return r.db.WithContext(ctx).
		Model(&entity.AchievementDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(updates).Error
}

// UserAchievementRepository 用户成就表数据库操作
type UserAchievementRepository struct {
	db *gorm.DB
}

// NewUserAchievementRepository 创建用户成就Repository实例
func NewUserAchievementRepository(db *gorm.DB) *UserAchievementRepository {
	return &UserAchievementRepository{db: db}
}

// Create 创建用户成就记录
func (r *UserAchievementRepository) Create(ctx context.Context, ua *entity.UserAchievementDOEntity) error {
	ua.CreatedAt = time.Now()
	return r.db.WithContext(ctx).Create(ua).Error
}

// GetByID 根据ID查询
func (r *UserAchievementRepository) GetByID(ctx context.Context, id int64) (*entity.UserAchievementDOEntity, error) {
	var ua entity.UserAchievementDOEntity
	err := r.db.WithContext(ctx).
		Where("id = ? AND deleted_at IS NULL", id).
		First(&ua).Error
	if err != nil {
		return nil, err
	}
	return &ua, nil
}

// GetByChildAndAchievement 根据儿童和成就查询
func (r *UserAchievementRepository) GetByChildAndAchievement(ctx context.Context, childID, achievementID int64) (*entity.UserAchievementDOEntity, error) {
	var ua entity.UserAchievementDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND achievement_id = ? AND deleted_at IS NULL", childID, achievementID).
		First(&ua).Error
	if err != nil {
		return nil, err
	}
	return &ua, nil
}

// GetByChildID 获取儿童所有成就
func (r *UserAchievementRepository) GetByChildID(ctx context.Context, childID int64) ([]*entity.UserAchievementDOEntity, error) {
	var achievements []*entity.UserAchievementDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND deleted_at IS NULL", childID).
		Order("unlock_date DESC").
		Find(&achievements).Error
	if err != nil {
		return nil, err
	}
	return achievements, nil
}

// GetUnviewed 获取未查看的成就
func (r *UserAchievementRepository) GetUnviewed(ctx context.Context, childID int64) ([]*entity.UserAchievementDOEntity, error) {
	var achievements []*entity.UserAchievementDOEntity
	err := r.db.WithContext(ctx).
		Where("child_id = ? AND is_viewed = ? AND deleted_at IS NULL", childID, false).
		Order("created_at DESC").
		Find(&achievements).Error
	if err != nil {
		return nil, err
	}
	return achievements, nil
}

// MarkViewed 标记已查看
func (r *UserAchievementRepository) MarkViewed(ctx context.Context, id int64) error {
	now := time.Now()
	return r.db.WithContext(ctx).
		Model(&entity.UserAchievementDOEntity{}).
		Where("id = ? AND deleted_at IS NULL", id).
		Updates(map[string]interface{}{
			"is_viewed": true,
			"viewed_at": now,
		}).Error
}

// Exists 检查是否已解锁
func (r *UserAchievementRepository) Exists(ctx context.Context, childID, achievementID int64) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.UserAchievementDOEntity{}).
		Where("child_id = ? AND achievement_id = ? AND deleted_at IS NULL", childID, achievementID).
		Count(&count).Error
	return count > 0, err
}

// CountUnviewed 统计未查看数量
func (r *UserAchievementRepository) CountUnviewed(ctx context.Context, childID int64) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&entity.UserAchievementDOEntity{}).
		Where("child_id = ? AND is_viewed = ? AND deleted_at IS NULL", childID, false).
		Count(&count).Error
	return count, err
}
