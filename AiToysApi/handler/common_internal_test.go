package handler

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"aitoys/aitoysapi/middleware"

	"github.com/gin-gonic/gin"
)

// TestScanInt64Valid 合法数字串解析成功。
func TestScanInt64Valid(t *testing.T) {
	cases := []struct {
		name    string
		input   string
		want    int64
		wantLen int
	}{
		{"单个数字", "7", 7, 1},
		{"多位数", "123", 123, 3},
		{"零", "0", 0, 1},
		{"前导零", "007", 7, 3},
		{"大数", "9007199254740993", 9007199254740993, 16},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var got int64
			n, err := scanInt64(c.input, &got)
			if err != nil {
				t.Fatalf("解析失败: %v", err)
			}
			if got != c.want {
				t.Fatalf("值不匹配: 期望 %d, 实际 %d", c.want, got)
			}
			if n != c.wantLen {
				t.Fatalf("消费长度不匹配: 期望 %d, 实际 %d", c.wantLen, n)
			}
		})
	}
}

// TestScanInt64Invalid 非法输入应返回错误且不写入目标。
func TestScanInt64Invalid(t *testing.T) {
	cases := []struct {
		name  string
		input string
	}{
		{"空串", ""},
		{"字母", "abc"},
		{"负号", "-1"},
		{"小数点", "1.5"},
		{"含空格", "1 2"},
		{"中文", "一二三"},
		{"十六进制", "0x1F"},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got := int64(-999)
			n, err := scanInt64(c.input, &got)
			if err == nil {
				t.Fatal("应返回错误")
			}
			if n != 0 {
				t.Fatalf("出错时消费长度应为 0, 实际 %d", n)
			}
			if got != -999 {
				t.Fatalf("出错时不应修改目标值, 实际 %d", got)
			}
		})
	}
}

// TestScanInt64ErrorMessage 错误信息应包含可读描述。
func TestScanInt64ErrorMessage(t *testing.T) {
	var v int64
	_, err := scanInt64("", &v)
	if err == nil {
		t.Fatal("应返回错误")
	}
	if err.Error() != "empty int" {
		t.Fatalf("错误信息不匹配: %s", err.Error())
	}

	_, err = scanInt64("1a", &v)
	if err == nil {
		t.Fatal("应返回错误")
	}
	if err.Error() != "invalid int: 1a" {
		t.Fatalf("错误信息不匹配: %s", err.Error())
	}
}

// TestIntErrError intErr 的 Error 方法。
func TestIntErrError(t *testing.T) {
	e := &intErr{s: "boom"}
	if e.Error() != "boom" {
		t.Fatalf("Error 不匹配: %s", e.Error())
	}
}

// TestGetOperatorIDPresent 上下文存在 userID 时应正确返回。
func TestGetOperatorIDPresent(t *testing.T) {
	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	c.Set(middleware.ContextUserIDKey, int64(1234))

	if got := GetOperatorID(c); got != 1234 {
		t.Fatalf("操作人 ID 不匹配: 期望 1234, 实际 %d", got)
	}
}

// TestGetOperatorIDAbsent 上下文无 userID 时返回 0。
func TestGetOperatorIDAbsent(t *testing.T) {
	c, _ := gin.CreateTestContext(httptest.NewRecorder())

	if got := GetOperatorID(c); got != 0 {
		t.Fatalf("应返回 0, 实际 %d", got)
	}
}

// TestGetOperatorIDWrongType 上下文值类型错误时返回 0。
func TestGetOperatorIDWrongType(t *testing.T) {
	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	c.Set(middleware.ContextUserIDKey, "1234") // 字符串而非 int64

	if got := GetOperatorID(c); got != 0 {
		t.Fatalf("类型不匹配时应返回 0, 实际 %d", got)
	}
}

// TestSuccessResponse Success 应输出 code=0 与 data。
func TestSuccessResponse(t *testing.T) {
	rec := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(rec)

	Success(c, map[string]any{"id": 1})

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: 期望 200, 实际 %d", rec.Code)
	}
	body := rec.Body.String()
	if !contains(body, `"code":0`) {
		t.Fatalf("响应体缺少 code=0: %s", body)
	}
	if !contains(body, `"message":"success"`) {
		t.Fatalf("响应体缺少 message: %s", body)
	}
	if !contains(body, `"data"`) {
		t.Fatalf("响应体缺少 data: %s", body)
	}
}

// TestFailResponse Fail 应输出业务码与消息，且不含 data。
func TestFailResponse(t *testing.T) {
	rec := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(rec)

	Fail(c, 40001, "参数错误")

	if rec.Code != http.StatusOK {
		t.Fatalf("状态码不匹配: 期望 200, 实际 %d", rec.Code)
	}
	body := rec.Body.String()
	if !contains(body, `"code":40001`) {
		t.Fatalf("响应体缺少 code=40001: %s", body)
	}
	if !contains(body, `"message":"参数错误"`) {
		t.Fatalf("响应体消息不匹配: %s", body)
	}
	if contains(body, `"data"`) {
		t.Fatalf("失败响应不应包含 data: %s", body)
	}
}

// TestParseIDParamValid 合法路径 ID 解析成功。
func TestParseIDParamValid(t *testing.T) {
	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	c.Params = gin.Params{{Key: "id", Value: "999"}}

	id, ok := parseIDParam(c)
	if !ok {
		t.Fatal("应解析成功")
	}
	if id != 999 {
		t.Fatalf("ID 不匹配: 期望 999, 实际 %d", id)
	}
}

// TestParseIDParamMissing 缺少 ID 参数应返回 40001。
func TestParseIDParamMissing(t *testing.T) {
	rec := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(rec)

	_, ok := parseIDParam(c)
	if ok {
		t.Fatal("应返回 false")
	}
	if !contains(rec.Body.String(), "缺少ID参数") {
		t.Fatalf("响应体不匹配: %s", rec.Body.String())
	}
}

// TestParseIDParamInvalid ID 格式非法应返回 40001。
func TestParseIDParamInvalid(t *testing.T) {
	rec := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(rec)
	c.Params = gin.Params{{Key: "id", Value: "abc"}}

	_, ok := parseIDParam(c)
	if ok {
		t.Fatal("应返回 false")
	}
	if !contains(rec.Body.String(), "ID格式错误") {
		t.Fatalf("响应体不匹配: %s", rec.Body.String())
	}
}

// contains 判断字符串是否包含子串（避免为测试引入 strings 包冲突）。
func contains(s, substr string) bool {
	return len(s) >= len(substr) && indexOf(s, substr) >= 0
}

// indexOf 返回子串首次出现的索引，未找到返回 -1。
func indexOf(s, substr string) int {
	for i := 0; i+len(substr) <= len(s); i++ {
		if s[i:i+len(substr)] == substr {
			return i
		}
	}
	return -1
}
