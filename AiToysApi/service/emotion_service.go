package service

import (
	"context"
	"errors"
	"math/rand"
	"time"

	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
)

// EmotionService 情绪日记业务逻辑
type EmotionService struct {
	emotionRepo *repository.EmotionLogRepository
	phraseRepo  *repository.EncouragementPhraseRepository
	alertRepo   *repository.ChildAlertRepository
}

// NewEmotionService 创建情绪Service实例
func NewEmotionService(
	emotionRepo *repository.EmotionLogRepository,
	phraseRepo *repository.EncouragementPhraseRepository,
	alertRepo *repository.ChildAlertRepository,
) *EmotionService {
	return &EmotionService{
		emotionRepo: emotionRepo,
		phraseRepo:  phraseRepo,
		alertRepo:   alertRepo,
	}
}

// RecordEmotion 记录情绪
func (s *EmotionService) RecordEmotion(ctx context.Context, req *EmotionRecordReq) (*entity.EmotionLogDOEntity, error) {
	if req.ChildID <= 0 {
		return nil, errors.New("儿童ID不能为空")
	}
	if req.DeviceID <= 0 {
		return nil, errors.New("设备ID不能为空")
	}

	logTime := req.LogTime
	if logTime == "" {
		logTime = time.Now().Format("15:04:05")
	}

	// 检查今日是否已记录
	today := time.Now()
	existing, _ := s.emotionRepo.GetByChildIDAndDate(ctx, req.ChildID, today)
	if existing != nil {
		return nil, errors.New("今日已记录情绪")
	}

	// 设置情绪颜色
	// 注意：GetByEmotionType 按情绪类型返回颜色，不能把 EmotionType(int) 直接转成
	// EmotionColor(string)，否则会得到无意义的单字符结果。
	emotionColor := string(entity.EmotionColor("").GetByEmotionType(entity.EmotionType(req.EmotionType)))

	// 生成AI回复
	aiResponse := s.getRandomPhrase(ctx, entity.PhraseCategoryEmotion, req.EmotionType)

	// 检查是否需要预警 (情绪类型为难过、生气、害怕时触发)
	hasAlert := req.EmotionType >= 3

	now := time.Now()
	log := &entity.EmotionLogDOEntity{
		ChildID:          req.ChildID,
		DeviceID:         req.DeviceID,
		LogDate:          now,
		LogTime:          logTime,
		EmotionType:      entity.EmotionType(req.EmotionType),
		EmotionColor:     emotionColor,
		EventText:        req.EventText,
		EventAudioURL:    req.EventAudioURL,
		AudioDuration:    req.AudioDuration,
		KeywordExtracted: req.KeywordExtracted,
		SentimentScore:   req.SentimentScore,
		AIResponseText:   &aiResponse,
		HasAlert:         hasAlert,
		ParentViewed:     false,
	}

	if err := s.emotionRepo.Create(ctx, log); err != nil {
		return nil, err
	}

	// 如果触发预警，创建预警记录
	if hasAlert {
		var alertType entity.AlertType
		if req.EmotionType == 4 {
			alertType = entity.AlertType("EMOTION_HIGH_RISK")
		} else if req.EmotionType == 5 {
			alertType = entity.AlertType("EMOTION_NEGATIVE")
		} else {
			alertType = entity.AlertType("EMOTIONAL_CHANGE")
		}
		alert := &entity.ChildAlertDOEntity{
			ChildID:      req.ChildID,
			DeviceID:     req.DeviceID,
			AlertType:    alertType,
			AlertLevel:   entity.AlertLevelWarning,
			AlertTitle:   "儿童情绪预警",
			AlertContent: aiResponse,
		}
		alert.CreatedBy = &req.OperatorID
		_ = s.alertRepo.Create(ctx, alert)
	}

	return log, nil
}

func (s *EmotionService) getRandomPhrase(ctx context.Context, category entity.PhraseCategory, emotionType int) string {
	phrases, err := s.phraseRepo.GetRandom(ctx, category, &emotionType, 5)
	if err != nil || len(phrases) == 0 {
		// 返回默认激励语
		defaultPhrases := map[int]string{
			1: "太棒了！今天你表现得真好！",
			2: "平静的感觉真美好，像湖面一样清澈。",
			3: "听上去这件事让你很难过…有这样的感觉是完全正常的。",
			4: "生气的时候，深呼吸一下，我们一起慢慢平静下来。",
			5: "害怕是正常的，有我在呢，我们一起面对。",
		}
		return defaultPhrases[emotionType]
	}
	idx := rand.Intn(len(phrases))
	return phrases[idx].Phrase
}

// GetTodayEmotion 获取今日情绪
func (s *EmotionService) GetTodayEmotion(ctx context.Context, childID int64) (*entity.EmotionLogDOEntity, error) {
	return s.emotionRepo.GetByChildIDAndDate(ctx, childID, time.Now())
}

// GetLatestEmotion 获取最新情绪
func (s *EmotionService) GetLatestEmotion(ctx context.Context, childID int64) (*entity.EmotionLogDOEntity, error) {
	return s.emotionRepo.GetLatest(ctx, childID)
}

// GetEmotionHistory 获取情绪历史
func (s *EmotionService) GetEmotionHistory(ctx context.Context, childID int64, start, end time.Time) ([]*entity.EmotionLogDOEntity, error) {
	return s.emotionRepo.GetByDateRange(ctx, childID, start, end)
}

// MarkEmotionViewed 标记情绪记录已查看
func (s *EmotionService) MarkEmotionViewed(ctx context.Context, id int64) error {
	return s.emotionRepo.MarkParentViewed(ctx, id)
}

// GetUnviewedEmotionAlerts 获取未查看的情绪预警
func (s *EmotionService) GetUnviewedEmotionAlerts(ctx context.Context, childID int64) ([]*entity.EmotionLogDOEntity, error) {
	return s.emotionRepo.GetUnviewedAlerts(ctx, childID)
}

// EmotionRecordReq 情绪记录请求
type EmotionRecordReq struct {
	ChildID          int64          `json:"childId" binding:"required"`
	DeviceID         int64          `json:"deviceId" binding:"required"`
	LogTime          string         `json:"logTime"`
	EmotionType      int            `json:"emotionType" binding:"required"`
	EventText        *string        `json:"eventText"`
	EventAudioURL    *string        `json:"eventAudioUrl"`
	AudioDuration    *int           `json:"audioDuration"`
	KeywordExtracted entity.JSONB   `json:"keywordExtracted"`
	SentimentScore   *float64       `json:"sentimentScore"`
	OperatorID       int64          `json:"-"`
}
