package middleware_test

import (
	"os"
	"testing"

	"aitoys/aitoysapi/internal/testutil"
)

func TestMain(m *testing.M) {
	testutil.ApplyTestConfig()
	os.Exit(m.Run())
}
