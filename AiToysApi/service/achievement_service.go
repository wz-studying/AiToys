package service

import (
	"context"
	"errors"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// AchievementService 成就业务逻辑
type AchievementService struct {
	achievementRepo *repository.AchievementRepository
	userAchRepo     *repository.UserAchievementRepository
}

// NewAchievementService 创建成就Service实例
func NewAchievementService(
	achievementRepo *repository.AchievementRepository,
	userAchRepo *repository.UserAchievementRepository,
) *AchievementService {
	return &AchievementService{
		achievementRepo: achievementRepo,
		userAchRepo:     userAchRepo,
	}
}

// GetAllAchievements 获取所有可用成就
func (s *AchievementService) GetAllAchievements(ctx context.Context) ([]*entity.AchievementDOEntity, error) {
	return s.achievementRepo.GetAll(ctx)
}

// GetChildAchievements 获取儿童已解锁成就
func (s *AchievementService) GetChildAchievements(ctx context.Context, childID int64) ([]*entity.UserAchievementDOEntity, error) {
	return s.userAchRepo.GetByChildID(ctx, childID)
}

// GetUnviewedAchievements 获取未查看的新成就
func (s *AchievementService) GetUnviewedAchievements(ctx context.Context, childID int64) ([]*entity.UserAchievementDOEntity, error) {
	return s.userAchRepo.GetUnviewed(ctx, childID)
}

// MarkViewed 标记成就已查看
func (s *AchievementService) MarkViewed(ctx context.Context, id int64) error {
	return s.userAchRepo.MarkViewed(ctx, id)
}

// CountUnviewed 统计未查看成就数量
func (s *AchievementService) CountUnviewed(ctx context.Context, childID int64) (int64, error) {
	return s.userAchRepo.CountUnviewed(ctx, childID)
}

// CheckAndUnlock 检查并解锁成就
func (s *AchievementService) CheckAndUnlock(ctx context.Context, childID int64, conditionType string, threshold int) (*entity.UserAchievementDOEntity, error) {
	achievements, err := s.achievementRepo.GetAll(ctx)
	if err != nil {
		return nil, err
	}

	for _, ach := range achievements {
		if ach.UnlockCondition.Type != conditionType {
			continue
		}
		if threshold < ach.UnlockCondition.Threshold {
			continue
		}
		if ach.UnlockCondition.TargetHabit != nil {
			continue
		}

		exists, err := s.userAchRepo.Exists(ctx, childID, ach.ID)
		if err != nil {
			continue
		}
		if exists {
			continue
		}

		ua := &entity.UserAchievementDOEntity{
			ChildID:       childID,
			AchievementID: ach.ID,
			UnlockDate:    time.Now(),
			UnlockProgress: entity.JSONB{
				"condition_type": conditionType,
				"current_value":  threshold,
				"threshold":      ach.UnlockCondition.Threshold,
			},
			IsViewed: false,
		}
		if err := s.userAchRepo.Create(ctx, ua); err != nil {
			continue
		}
		return ua, nil
	}
	return nil, nil
}

// UnlockAchievement 手动解锁成就
func (s *AchievementService) UnlockAchievement(ctx context.Context, childID, achievementID int64) (*entity.UserAchievementDOEntity, error) {
	exists, err := s.userAchRepo.Exists(ctx, childID, achievementID)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, errors.New("成就已解锁")
	}

	_, err = s.achievementRepo.GetByID(ctx, achievementID)
	if err != nil {
		return nil, errors.New("成就不存在")
	}

	ua := &entity.UserAchievementDOEntity{
		ChildID:       childID,
		AchievementID: achievementID,
		UnlockDate:    time.Now(),
		UnlockProgress: entity.JSONB{
			"manual_unlock": true,
		},
		IsViewed: false,
	}
	if err := s.userAchRepo.Create(ctx, ua); err != nil {
		return nil, err
	}

	return ua, nil
}
