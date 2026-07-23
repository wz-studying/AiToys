package handler

import (
	"math/rand"
	"net/http"
	"time"

	"aitoys/aitoysapi/repository"

	"github.com/gin-gonic/gin"
)

// EncouragementPhraseHandler 激励语HTTP处理器
type EncouragementPhraseHandler struct {
	phraseRepo *repository.EncouragementPhraseRepository
}

// NewEncouragementPhraseHandler 创建激励语Handler
func NewEncouragementPhraseHandler(phraseRepo *repository.EncouragementPhraseRepository) *EncouragementPhraseHandler {
	return &EncouragementPhraseHandler{phraseRepo: phraseRepo}
}

// GetRandomPhrase 获取随机激励语
func (h *EncouragementPhraseHandler) GetRandomPhrase(c *gin.Context) {
	phrases, err := h.phraseRepo.GetRandom(c.Request.Context(), "", nil, 10)
	if err != nil || len(phrases) == 0 {
		c.JSON(http.StatusOK, gin.H{
			"code":    0,
			"message": "success",
			"data": gin.H{
				"text": getDefaultPhrase(),
			},
		})
		return
	}

	idx := rand.Intn(len(phrases))
	c.JSON(http.StatusOK, gin.H{
		"code":    0,
		"message": "success",
		"data": gin.H{
			"text": phrases[idx].Phrase,
		},
	})
}

// getDefaultPhrase 获取默认激励语
func getDefaultPhrase() string {
	phrases := []string{
		"每一天都是新的成长，陪伴是最长情的告白",
		"你的努力，时间都看得见",
		"今天的你，比昨天更棒",
		"用心陪伴，静待花开",
		"每一个小习惯，都在塑造未来的你",
		"坚持的力量，超乎想象",
		"小小的坚持，大大的收获",
		"你是最棒的相信自己",
	}
	rand.Seed(time.Now().UnixNano())
	return phrases[rand.Intn(len(phrases))]
}
