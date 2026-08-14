package handler

import (
	"fmt"
	"math"
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// SunriseSunsetHandler 日出日落HTTP处理器
type SunriseSunsetHandler struct {
	cache      map[string]cachedResult
	cacheMutex sync.RWMutex
}

type cachedResult struct {
	sunrise string
	sunset  string
	expires time.Time
}

func NewSunriseSunsetHandler() *SunriseSunsetHandler {
	return &SunriseSunsetHandler{
		cache: make(map[string]cachedResult),
	}
}

// GetSunriseSunset 获取日出日落时间（本地开发调试模式，直接返回模拟数据）
func (h *SunriseSunsetHandler) GetSunriseSunset(c *gin.Context) {
	latStr := c.Query("lat")
	lonStr := c.Query("lon")

	// 参数校验
	if latStr == "" || lonStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{
			"code":    40001,
			"message": "缺少必要参数：lat 和 lon 都是必填的",
		})
		return
	}

	// 解析并校验经纬度
	lat, err := parseFloat(latStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"code":    40002,
			"message": fmt.Sprintf("纬度参数无效：%s", latStr),
		})
		return
	}

	lon, err := parseFloat(lonStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"code":    40003,
			"message": fmt.Sprintf("经度参数无效：%s", lonStr),
		})
		return
	}

	// 校验经纬度范围
	if lat < -90 || lat > 90 {
		c.JSON(http.StatusBadRequest, gin.H{
			"code":    40004,
			"message": fmt.Sprintf("纬度必须在 -90 到 90 之间，当前值：%f", lat),
		})
		return
	}

	if lon < -180 || lon > 180 {
		c.JSON(http.StatusBadRequest, gin.H{
			"code":    40005,
			"message": fmt.Sprintf("经度必须在 -180 到 180 之间，当前值：%f", lon),
		})
		return
	}

	// 构建缓存key（保留6位小数精度）
	cacheKey := fmt.Sprintf("%.6f,%.6f", lat, lon)

	// 尝试从缓存获取
	h.cacheMutex.RLock()
	cached, exists := h.cache[cacheKey]
	h.cacheMutex.RUnlock()

	if exists && time.Now().Before(cached.expires) {
		c.JSON(http.StatusOK, gin.H{
			"sunrise": cached.sunrise,
			"sunset":  cached.sunset,
		})
		return
	}

	// 本地开发调试模式：直接返回模拟UTC时间数据
	mockSunrise := "2026-08-13T03:20:00Z"
	mockSunset := "2026-08-13T17:45:00Z"

	// 缓存结果（12小时）- 保留结构体，后续启用真实接口时可用
	h.cacheMutex.Lock()
	h.cache[cacheKey] = cachedResult{
		sunrise: mockSunrise,
		sunset:  mockSunset,
		expires: time.Now().Add(12 * time.Hour),
	}
	h.cacheMutex.Unlock()

	c.JSON(http.StatusOK, gin.H{
		"sunrise": mockSunrise,
		"sunset":  mockSunset,
	})
}

// parseFloat 解析浮点数（避免引入strconv，使用math包）
func parseFloat(s string) (float64, error) {
	var result float64
	var fraction float64 = 1
	var negative bool
	var seenDigit bool

	for i := 0; i < len(s); i++ {
		c := s[i]

		if c == '-' && i == 0 {
			negative = true
			continue
		}

		if c == '.' {
			if seenDigit == false && i == 0 {
				fraction = 0.1
				continue
			}
			if fraction != 1 {
				return 0, fmt.Errorf("invalid float")
			}
			fraction = 0.1
			continue
		}

		if c < '0' || c > '9' {
			return 0, fmt.Errorf("invalid float")
		}

		seenDigit = true
		digit := float64(c - '0')

		if fraction == 1 {
			result = result*10 + digit
		} else {
			result += digit * fraction
			fraction *= 0.1
		}
	}

	if !seenDigit && !negative && len(s) > 0 && s[0] != '.' {
		return 0, fmt.Errorf("invalid float")
	}

	if math.IsNaN(result) || math.IsInf(result, 0) {
		return 0, fmt.Errorf("invalid float")
	}

	if negative {
		result = -result
	}

	return result, nil
}
