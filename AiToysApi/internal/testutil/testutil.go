package testutil

import (
	"bytes"
	"context"
	"database/sql/driver"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"
	"time"

	"aitoys/aitoysapi/internal/jwt"
	"aitoys/aitoysapi/middleware"
	"aitoys/aitoysapi/model/entity"
	"aitoys/aitoysapi/repository"
	"aitoys/aitoysapi/router"
	"aitoys/aitoysapi/service"

	"github.com/DATA-DOG/go-sqlmock"
	"github.com/gin-gonic/gin"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// MockDB 封装 sqlmock 与 GORM，便于断言期望的 SQL 行为。
type MockDB struct {
	SQL  sqlmock.Sqlmock
	GORM *gorm.DB
	t    testing.TB
}

func NewMockDB(t testing.TB) *MockDB {
	t.Helper()

	sqlDB, mock, err := sqlmock.New(sqlmock.QueryMatcherOption(sqlmock.QueryMatcherRegexp))
	if err != nil {
		t.Fatalf("创建 sqlmock 失败: %v", err)
	}

	gdb, err := gorm.Open(postgres.New(postgres.Config{
		Conn: sqlDB,
	}), &gorm.Config{
		Logger:                 logger.Default.LogMode(logger.Silent),
		SkipDefaultTransaction: true,
		DisableAutomaticPing:   true,
	})
	if err != nil {
		t.Fatalf("创建 GORM mock 失败: %v", err)
	}

	t.Cleanup(func() {
		_ = sqlDB.Close()
	})

	return &MockDB{SQL: mock, GORM: gdb, t: t}
}

// ExpectQuery 期望一条查询（正则匹配 SQL）。
func (m *MockDB) ExpectQuery(pattern string) *sqlmock.ExpectedQuery {
	m.t.Helper()
	return m.SQL.ExpectQuery(regexp.QuoteMeta(pattern))
}

func (m *MockDB) ExpectQueryLoose(pattern string) *sqlmock.ExpectedQuery {
	m.t.Helper()
	return m.SQL.ExpectQuery(pattern)
}

// ExpectQueryRegex 期望一条查询（正则匹配 SQL，调用方自行提供正则）。
func (m *MockDB) ExpectQueryRegex(pattern string) *sqlmock.ExpectedQuery {
	m.t.Helper()
	return m.SQL.ExpectQuery(pattern)
}

// ExpectExec 期望一条执行语句。
func (m *MockDB) ExpectExec(pattern string) *sqlmock.ExpectedExec {
	m.t.Helper()
	return m.SQL.ExpectExec(regexp.QuoteMeta(pattern))
}

// ExpectExecRegex 期望一条执行语句（正则）。
func (m *MockDB) ExpectExecRegex(pattern string) *sqlmock.ExpectedExec {
	m.t.Helper()
	return m.SQL.ExpectExec(pattern)
}

func (m *MockDB) ExpectExecLoose(pattern string) *sqlmock.ExpectedExec {
	m.t.Helper()
	return m.SQL.ExpectExec(pattern)
}

// NewRows 创建 sqlmock 结果集行，可直接传给 WillReturnRows。
func NewRows(columns ...string) *sqlmock.Rows {
	return sqlmock.NewRows(columns)
}

func NewRowsWithRows(columns []string, rows [][]driver.Value) *sqlmock.Rows {
	r := sqlmock.NewRows(columns)
	for _, row := range rows {
		r.AddRow(row...)
	}
	return r
}

func Rows(columns []string, rows ...[]driver.Value) *sqlmock.Rows {
	r := sqlmock.NewRows(columns)
	for _, row := range rows {
		r.AddRow(row...)
	}
	return r
}

// RowsBuilder 构造 sqlmock 结果集行（链式写法）。
type RowsBuilder struct {
	rows *sqlmock.Rows
}

// NewRowsBuilder 创建链式行构造器。
func NewRowsBuilder(columns ...string) *RowsBuilder {
	return &RowsBuilder{rows: sqlmock.NewRows(columns)}
}

// AddRow 追加一行。
func (b *RowsBuilder) AddRow(vals ...driver.Value) *RowsBuilder {
	b.rows.AddRow(vals...)
	return b
}

// Build 返回最终的 sqlmock.Rows。
func (b *RowsBuilder) Build() *sqlmock.Rows {
	return b.rows
}

// TestEngine 封装 Gin 测试引擎。
type TestEngine struct {
	Engine *gin.Engine
	Mock   *MockDB
	// Token 测试令牌管理器，Do 默认携带 userID=1 的令牌。
	Token *jwt.TokenManager
	t     testing.TB
}

// NewTestEngine 创建 Gin 测试引擎（Test 模式，关闭调试日志）。
func NewTestEngine(t testing.TB) *TestEngine {
	t.Helper()
	gin.SetMode(gin.TestMode)
	engine := gin.New()
	engine.RedirectTrailingSlash = false
	return &TestEngine{
		Engine: engine,
		Mock:   NewMockDB(t),
		Token:  TestTokenManager(),
		t:      t,
	}
}

// WithRecovery 挂载 panic 恢复中间件，避免单个用例 panic 影响整包测试。
func (te *TestEngine) WithRecovery() *TestEngine {
	te.Engine.Use(gin.CustomRecovery(func(c *gin.Context, recovered any) {
		c.JSON(http.StatusInternalServerError, gin.H{
			"code":    50000,
			"message": fmt.Sprintf("panic: %v", recovered),
		})
	}))
	return te
}

func (te *TestEngine) WithMiddleware() *TestEngine {
	te.Engine.Use(middleware.RequestID())
	te.Engine.Use(middleware.Recovery())
	te.Engine.Use(middleware.CORS())
	return te
}

// DoWithHeaders 发起一次带自定义请求头的 HTTP 请求。
func (te *TestEngine) DoWithHeaders(method, target string, body any, headers map[string]string) *Response {
	te.t.Helper()

	var reader *bytes.Reader
	switch b := body.(type) {
	case nil:
		reader = bytes.NewReader(nil)
	case string:
		reader = bytes.NewReader([]byte(b))
	case []byte:
		reader = bytes.NewReader(b)
	default:
		raw, err := json.Marshal(b)
		if err != nil {
			te.t.Fatalf("序列化请求体失败: %v", err)
		}
		reader = bytes.NewReader(raw)
	}

	req := httptest.NewRequest(method, target, reader)
	req.Header.Set("Content-Type", "application/json")
	for k, v := range headers {
		req.Header.Set(k, v)
	}

	rec := httptest.NewRecorder()
	te.Engine.ServeHTTP(rec, req)

	return &Response{
		Code:    rec.Code,
		Header:  rec.Header(),
		Body:    rec.Body.String(),
		rec:     rec,
		Request: req,
	}
}

// Do 发起一次 HTTP 请求并返回响应记录。
// 路由启用鉴权时自动携带 userID=1 的访问令牌。
func (te *TestEngine) Do(method, target string, body any) *Response {
	te.t.Helper()

	headers := map[string]string{}
	if token, err := te.Token.GenerateAccess(1); err == nil {
		headers["Authorization"] = "Bearer " + token
	}
	return te.DoWithHeaders(method, target, body, headers)
}

// DoAnonymous 发起不带身份令牌的请求，用于鉴权拒绝用例。
func (te *TestEngine) DoAnonymous(method, target string, body any) *Response {
	te.t.Helper()

	var reader *bytes.Reader
	switch b := body.(type) {
	case nil:
		reader = bytes.NewReader(nil)
	case string:
		reader = bytes.NewReader([]byte(b))
	case []byte:
		reader = bytes.NewReader(b)
	default:
		raw, err := json.Marshal(b)
		if err != nil {
			te.t.Fatalf("序列化请求体失败: %v", err)
		}
		reader = bytes.NewReader(raw)
	}

	req := httptest.NewRequest(method, target, reader)
	req.Header.Set("Content-Type", "application/json")

	rec := httptest.NewRecorder()
	te.Engine.ServeHTTP(rec, req)

	return &Response{
		Code:    rec.Code,
		Header:  rec.Header(),
		Body:    rec.Body.String(),
		rec:     rec,
		Request: req,
	}
}

// Response 封装 HTTP 响应。
type Response struct {
	Code    int
	Header  http.Header
	Body    string
	rec     *httptest.ResponseRecorder
	Request *http.Request
}

// JSON 解析响应体为通用 map。
func (r *Response) JSON() map[string]any {
	out := map[string]any{}
	if err := json.Unmarshal([]byte(r.Body), &out); err != nil {
		return map[string]any{}
	}
	return out
}

// Data 解析响应体的 data 字段为通用 map。
func (r *Response) Data() map[string]any {
	data, _ := r.JSON()["data"].(map[string]any)
	return data
}

// List 解析响应体的 data.list 字段为切片。
func (r *Response) List() []any {
	data, _ := r.JSON()["data"].(map[string]any)
	list, _ := data["list"].([]any)
	return list
}

// AssertCode 断言业务码（JSON 中的 code 字段）。
func (r *Response) AssertCode(t testing.TB, expected int) {
	t.Helper()
	body := r.JSON()
	got, ok := body["code"]
	if !ok {
		t.Fatalf("响应缺少 code 字段, body=%s", r.Body)
	}
	gotInt, ok := got.(float64)
	if !ok {
		t.Fatalf("code 字段类型错误: %T, body=%s", got, r.Body)
	}
	if int(gotInt) != expected {
		t.Fatalf("业务码不匹配: 期望 %d, 实际 %d, body=%s", expected, int(gotInt), r.Body)
	}
}

// AssertHTTPStatus 断言 HTTP 状态码。
func (r *Response) AssertHTTPStatus(t testing.TB, expected int) {
	t.Helper()
	if r.Code != expected {
		t.Fatalf("HTTP 状态码不匹配: 期望 %d, 实际 %d, body=%s", expected, r.Code, r.Body)
	}
}

// AssertSuccess 断言业务码为 0（成功）。
func (r *Response) AssertSuccess(t testing.TB) {
	t.Helper()
	r.AssertCode(t, 0)
}

// AssertContains 断言响应体包含指定子串。
func (r *Response) AssertContains(t testing.TB, substr string) {
	t.Helper()
	if !strings.Contains(r.Body, substr) {
		t.Fatalf("响应体未包含 %q, body=%s", substr, r.Body)
	}
}

// Fixtures 常用测试数据构造器。
var Fixtures = struct {
	// User 构造一个用户实体（密码为明文，由 service 层负责哈希）。
	User func(id int64, username string) *entity.UserDOEntity
	// Points 构造一个积分账户实体。
	Points func(childID int64, total, used int) *entity.ChildPointsDOEntity
	// Task 构造一个习惯任务实体。
	Task func(id, childID int64, name string) *entity.HabitTaskDOEntity
}{
	User: func(id int64, username string) *entity.UserDOEntity {
		return &entity.UserDOEntity{
			ID:       id,
			Username: username,
			Password: "hashed-password",
			Status:   entity.UserStatusNormal,
		}
	},
	Points: func(childID int64, total, used int) *entity.ChildPointsDOEntity {
		return &entity.ChildPointsDOEntity{
			ChildID:     childID,
			TotalPoints: total,
			UsedPoints:  used,
		}
	},
	Task: func(id, childID int64, name string) *entity.HabitTaskDOEntity {
		return &entity.HabitTaskDOEntity{
			ID:           id,
			ChildID:      childID,
			TaskName:     name,
			RepeatType:   entity.RepeatTypeDaily,
			RepeatDays:   entity.IntArray{},
			RewardPoints: 10,
			Status:       entity.HabitTaskStatusNormal,
		}
	},
}

// ExpectationsWereMet 校验所有期望的 SQL 是否都已满足。
func (m *MockDB) ExpectationsWereMet() error {
	m.t.Helper()
	return m.SQL.ExpectationsWereMet()
}

// AssertExpectations 校验期望，未满足则测试失败并打印缺失信息。
func (m *MockDB) AssertExpectations() {
	m.t.Helper()
	if err := m.SQL.ExpectationsWereMet(); err != nil {
		m.t.Fatalf("SQL 期望未满足: %v", err)
	}
}

// StringPtr 返回字符串指针。
func StringPtr(s string) *string { return &s }

// Int64Ptr 返回 int64 指针。
func Int64Ptr(v int64) *int64 { return &v }

// IntPtr 返回 int 指针。
func IntPtr(v int) *int { return &v }

// BoolPtr 返回 bool 指针。
func BoolPtr(v bool) *bool { return &v }

// Float64Ptr 返回 float64 指针。
func Float64Ptr(v float64) *float64 { return &v }

// UserColumns 用户表查询常用列集合。
var UserColumns = []string{
	"id", "username", "email", "password", "nickname", "avatar", "phone",
	"email_verified", "status", "login_attempts", "lock_until", "last_login_at",
	"ext_data", "created_at", "created_by", "updated_at", "updated_by", "deleted_at",
}

// PointsColumns 积分表列集合。
var PointsColumns = []string{
	"id", "child_id", "total_points", "used_points", "ext_data",
	"created_at", "created_by", "updated_at", "updated_by", "deleted_at",
}

// TaskColumns 任务表列集合。
var TaskColumns = []string{
	"id", "child_id", "task_name", "task_desc", "remind_time", "repeat_type",
	"repeat_days", "reward_points", "sort_order", "icon", "game_mode",
	"encourage_phrase", "daily_target", "status", "ext_data",
	"created_at", "created_by", "updated_at", "updated_by", "deleted_at",
}

// RecordColumns 打卡记录表列集合。
var RecordColumns = []string{
	"id", "task_id", "complete_date", "is_finish", "finish_time",
	"ext_data", "created_at", "created_by", "updated_at", "updated_by", "deleted_at",
}

// AlertColumns 预警表列集合。
var AlertColumns = []string{
	"id", "child_id", "device_id", "alert_type", "alert_level", "alert_title",
	"alert_content", "alert_data", "is_read", "read_at", "is_handled",
	"handled_at", "handled_by", "handle_remark", "ext_data",
	"created_at", "created_by", "updated_at", "updated_by", "deleted_at",
}

// TransColumns 积分流水表列集合。
var TransColumns = []string{
	"id", "child_id", "amount", "type", "ref_id", "remark",
	"ext_data", "created_at", "created_by", "updated_at", "updated_by", "deleted_at",
}

func Now() time.Time {
	return time.Date(2026, 12, 4, 10, 0, 0, 0, time.Local)
}

// Ctx 返回测试用 context。
func Ctx() context.Context {
	return context.Background()
}

// RoutedServices 汇总所有 service，便于 handler 层测试注入。
type RoutedServices struct {
	User        *service.UserService
	Child       *service.ChildInfoService
	Device      *service.DeviceService
	Session     *service.ChatSessionService
	Message     *service.ChatMessageService
	ChatAI      *service.ChatAIService
	Task        *service.HabitTaskService
	Record      *service.HabitRecordService
	Points      *service.ChildPointsService
	Alert       *service.ChildAlertService
	Emotion     *service.EmotionService
	Achievement *service.AchievementService
	Feedback    *service.FeedbackService
}

// NewRoutedServices 基于给定的 GORM 实例装配全部 service。
func NewRoutedServices(db *gorm.DB) *RoutedServices {
	userRepo := repository.NewUserRepository(db)
	childRepo := repository.NewChildInfoRepository(db)
	deviceRepo := repository.NewDeviceRepository(db)
	sessionRepo := repository.NewChatSessionRepository(db)
	messageRepo := repository.NewChatMessageRepository(db)
	taskRepo := repository.NewHabitTaskRepository(db)
	recordRepo := repository.NewHabitRecordRepository(db)
	pointsRepo := repository.NewChildPointsRepository(db)
	pointsTransRepo := repository.NewPointsTransactionRepository(db)
	alertRepo := repository.NewChildAlertRepository(db)
	emotionRepo := repository.NewEmotionLogRepository(db)
	achievementRepo := repository.NewAchievementRepository(db)
	userAchRepo := repository.NewUserAchievementRepository(db)
	phraseRepo := repository.NewEncouragementPhraseRepository(db)
	feedbackRepo := repository.NewFeedbackRepository(db)

	return &RoutedServices{
		User:        service.NewUserService(userRepo),
		Child:       service.NewChildInfoService(childRepo, pointsRepo),
		Device:      service.NewDeviceService(deviceRepo),
		Session:     service.NewChatSessionService(sessionRepo, deviceRepo),
		Message:     service.NewChatMessageService(messageRepo),
		ChatAI:      service.NewChatAIService(messageRepo, service.NewChatSessionService(sessionRepo, deviceRepo), service.NewChildInfoService(childRepo, pointsRepo), service.NewChildPointsService(db, pointsRepo, pointsTransRepo), service.NewHabitTaskService(taskRepo)),
		Task:        service.NewHabitTaskService(taskRepo),
		Record:      service.NewHabitRecordService(db, recordRepo, taskRepo, pointsRepo, pointsTransRepo),
		Points:      service.NewChildPointsService(db, pointsRepo, pointsTransRepo),
		Alert:       service.NewChildAlertService(alertRepo),
		Emotion:     service.NewEmotionService(emotionRepo, phraseRepo, alertRepo),
		Achievement: service.NewAchievementService(achievementRepo, userAchRepo),
		Feedback:    service.NewFeedbackService(feedbackRepo),
	}
}

// testJWTSecret 测试用签名密钥，长度满足最小要求。
const testJWTSecret = "test-secret-key-for-integration-0123456789"

// TestTokenManager 返回测试用令牌管理器。
func TestTokenManager() *jwt.TokenManager {
	return jwt.NewTokenManager(testJWTSecret, jwt.DefaultTTL)
}

// TestAccessToken 签发指定用户的访问令牌。
func TestAccessToken(t *testing.T, userID int64) string {
	t.Helper()
	tm := TestTokenManager()
	token, err := tm.GenerateAccess(userID)
	if err != nil {
		t.Fatalf("生成测试令牌失败: %v", err)
	}
	return token
}

func RegisterRoutes(engine *gin.Engine, svc *RoutedServices) {
	api := engine.Group("/api/v1")

	deps := &router.Dependencies{
		User:        svc.User,
		Child:       svc.Child,
		Device:      svc.Device,
		Session:     svc.Session,
		Message:     svc.Message,
		Task:        svc.Task,
		Record:      svc.Record,
		Points:      svc.Points,
		Alert:       svc.Alert,
		Emotion:     svc.Emotion,
		Achievement: svc.Achievement,
		Feedback:    svc.Feedback,
		Phrase:      repository.NewEncouragementPhraseRepository(nil),
		Tokens:      TestTokenManager(),
	}
	deps.RegisterAll(api)

	router.RegisterHealth(engine)
}
