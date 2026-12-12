package jwt

import (
	"errors"
	"sync"
	"testing"
	"time"
)

// fakeStore 模拟共享吊销存储。
type fakeStore struct {
	mu   sync.Mutex
	data map[string]time.Time
	err  error
}

func newFakeStore() *fakeStore {
	return &fakeStore{data: map[string]time.Time{}}
}

func (s *fakeStore) Revoke(tokenID string, expiresAt time.Time) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.data[tokenID] = expiresAt
	return s.err
}

func (s *fakeStore) IsRevoked(tokenID string) (bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	exp, ok := s.data[tokenID]
	return ok && exp.After(time.Now()), s.err
}

func (s *fakeStore) Cleanup() (int, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	removed := 0
	for id, exp := range s.data {
		if !exp.After(time.Now()) {
			delete(s.data, id)
			removed++
		}
	}
	return removed, s.err
}

// TestSharedRevokerAcrossInstances 一个实例吊销，另一个实例立即可见。
func TestSharedRevokerAcrossInstances(t *testing.T) {
	store := newFakeStore()
	a := NewSharedRevoker(store)
	b := NewSharedRevoker(store)

	a.Revoke("jti-1", time.Now().Add(time.Hour))

	if !b.IsRevoked("jti-1") {
		t.Fatal("共享存储下其他实例应看到吊销")
	}
}

// TestSharedRevokerStoreErrorFailsClosed 存储异常时按已吊销处理。
func TestSharedRevokerStoreErrorFailsClosed(t *testing.T) {
	store := newFakeStore()
	store.err = errors.New("db down")
	r := NewSharedRevoker(store)

	if !r.IsRevoked("any") {
		t.Fatal("存储异常应拒绝令牌")
	}
}

// TestSharedRevokerCleanup 清理走共享存储。
func TestSharedRevokerCleanup(t *testing.T) {
	store := newFakeStore()
	store.data["expired"] = time.Now().Add(-time.Minute)
	r := NewSharedRevoker(store)

	if removed := r.Cleanup(); removed != 1 {
		t.Fatalf("应清理 1 条: %d", removed)
	}
}
