package entity

import "time"

// EmotionType 情绪类型枚举
type EmotionType int

const (
	EmotionTypeHappy EmotionType = 1 // 开心
	EmotionTypeCalm  EmotionType = 2 // 平静
	EmotionTypeSad   EmotionType = 3 // 难过
	EmotionTypeAngry EmotionType = 4 // 生气
	EmotionTypeFear  EmotionType = 5 // 害怕
)

func (e EmotionType) GetByCode(code int) EmotionType {
	return EmotionType(code)
}

func (e EmotionType) Desc() string {
	switch e {
	case EmotionTypeHappy:
		return "开心"
	case EmotionTypeCalm:
		return "平静"
	case EmotionTypeSad:
		return "难过"
	case EmotionTypeAngry:
		return "生气"
	case EmotionTypeFear:
		return "害怕"
	default:
		return "未知"
	}
}

// EmotionColor 情绪颜色
type EmotionColor string

const (
	EmotionColorGreen  EmotionColor = "#4CAF50" // 绿色-开心
	EmotionColorBlue   EmotionColor = "#2196F3" // 蓝色-平静
	EmotionColorYellow EmotionColor = "#FFC107" // 黄色-难过
	EmotionColorRed    EmotionColor = "#FF5722" // 红色-生气
	EmotionColorPurple EmotionColor = "#9C27B0" // 紫色-害怕
)

func (c EmotionColor) GetByEmotionType(e EmotionType) EmotionColor {
	switch e {
	case EmotionTypeHappy:
		return EmotionColorGreen
	case EmotionTypeCalm:
		return EmotionColorBlue
	case EmotionTypeSad:
		return EmotionColorYellow
	case EmotionTypeAngry:
		return EmotionColorRed
	case EmotionTypeFear:
		return EmotionColorPurple
	default:
		return ""
	}
}

// EmotionLogDOEntity 情绪日记记录表
type EmotionLogDOEntity struct {
	ID                 int64       `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID            int64       `json:"childId" gorm:"column:child_id;not null"`
	DeviceID           int64       `json:"deviceId" gorm:"column:device_id;not null"`
	LogDate            time.Time   `json:"logDate" gorm:"column:log_date;not null"`
	LogTime            string      `json:"logTime" gorm:"column:log_time;type:time;not null"`
	EmotionType        EmotionType `json:"emotionType" gorm:"column:emotion_type;not null"`
	EmotionColor       string      `json:"emotionColor" gorm:"column:emotion_color;size:20"`
	EventText          *string     `json:"eventText" gorm:"column:event_text;type:text"`
	EventAudioURL      *string     `json:"eventAudioUrl" gorm:"column:event_audio_url;size:255"`
	AudioDuration      *int        `json:"audioDuration" gorm:"column:audio_duration"`
	KeywordExtracted   JSONB       `json:"keywordExtracted" gorm:"column:keyword_extracted;type:jsonb"`
	SentimentScore     *float64    `json:"sentimentScore" gorm:"column:sentiment_score;type:decimal(3,2)"`
	AIResponseText     *string     `json:"aiResponseText" gorm:"column:ai_response_text;type:text"`
	AIResponseAudioURL *string     `json:"aiResponseAudioUrl" gorm:"column:ai_response_audio_url;size:255"`
	HasAlert           bool        `json:"hasAlert" gorm:"column:has_alert;default:false"`
	ParentViewed       bool        `json:"parentViewed" gorm:"column:parent_viewed;default:false"`
	ExtData            JSONB       `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt          time.Time   `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt          time.Time   `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy          *int64      `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt          *time.Time  `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (EmotionLogDOEntity) TableName() string {
	return "emotion_log"
}

// EmotionAnalysisDOEntity 情绪分析结果表
type EmotionAnalysisDOEntity struct {
	ID               int64      `json:"id" gorm:"primaryKey;autoIncrement"`
	ChildID          int64      `json:"childId" gorm:"column:child_id;not null"`
	AnalysisDate     time.Time  `json:"analysisDate" gorm:"column:analysis_date;not null"`
	EmotionSequence  JSONB      `json:"emotionSequence" gorm:"column:emotion_sequence;type:jsonb"`
	DominantEmotion  *int       `json:"dominantEmotion" gorm:"column:dominant_emotion"`
	EmotionStability *float64   `json:"emotionStability" gorm:"column:emotion_stability;type:decimal(3,2)"`
	PositiveRatio    *float64   `json:"positiveRatio" gorm:"column:positive_ratio;type:decimal(3,2)"`
	NegativeRatio    *float64   `json:"negativeRatio" gorm:"column:negative_ratio;type:decimal(3,2)"`
	TopKeywords      JSONB      `json:"topKeywords" gorm:"column:top_keywords;type:jsonb"`
	HabitCorrelation JSONB      `json:"habitCorrelation" gorm:"column:habit_correlation;type:jsonb"`
	ExtData          JSONB      `json:"extData" gorm:"column:ext_data;type:jsonb"`
	CreatedAt        time.Time  `json:"createdAt" gorm:"column:created_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedAt        time.Time  `json:"updatedAt" gorm:"column:updated_at;not null;default:CURRENT_TIMESTAMP"`
	UpdatedBy        *int64     `json:"updatedBy" gorm:"column:updated_by"`
	DeletedAt        *time.Time `json:"deletedAt" gorm:"column:deleted_at;index"`
}

func (EmotionAnalysisDOEntity) TableName() string {
	return "emotion_analysis"
}
