package hub

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/redis/go-redis/v9"
)

// liveRedisClient 连接本机 Redis，不可用时跳过测试。
func liveRedisClient(t *testing.T) *redis.Client {
	t.Helper()
	addr := os.Getenv("TEST_REDIS_ADDR")
	if addr == "" {
		addr = "localhost:6379"
	}
	client := redis.NewClient(&redis.Options{Addr: addr, Password: os.Getenv("TEST_REDIS_PASSWORD")})
	if err := client.Ping(context.Background()).Err(); err != nil {
		client.Close()
		t.Skipf("本机 Redis 不可用，跳过集成测试: %v", err)
	}
	t.Cleanup(func() { client.Close() })
	return client
}

// TestRedisBusPollReplaysAfterSeq 跨实例事件写入共享日志后可拉取。
func TestRedisBusPollReplaysAfterSeq(t *testing.T) {
	client := liveRedisClient(t)
	bus := NewRedisBus(client)
	uid := int64(900001)
	t.Cleanup(func() {
		client.Del(context.Background(), pollKeyPrefix+"900001", pollSeqKeyPrefix+"900001")
	})

	if err := bus.Publish(uid, EventPointsChanged, map[string]interface{}{"v": 1}); err != nil {
		t.Fatalf("发布失败: %v", err)
	}
	if err := bus.Publish(uid, EventPointsChanged, map[string]interface{}{"v": 2}); err != nil {
		t.Fatalf("发布失败: %v", err)
	}

	events, seq, err := bus.Poll(context.Background(), uid, 0, time.Millisecond)
	if err != nil {
		t.Fatalf("拉取失败: %v", err)
	}
	if len(events) != 2 || seq != 2 {
		t.Fatalf("期望 2 条事件 seq=2, 实际 %d 条 seq=%d", len(events), seq)
	}

	events, _, _ = bus.Poll(context.Background(), uid, 1, time.Millisecond)
	if len(events) != 1 || events[0].Seq != 2 {
		t.Fatalf("last=1 应只返回序号 2: %+v", events)
	}
}

// TestRedisBusSubscribeReceives 发布的事件应被订阅方收到。
func TestRedisBusSubscribeReceives(t *testing.T) {
	client := liveRedisClient(t)
	bus := NewRedisBus(client)

	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	got := make(chan EventType, 1)
	go bus.Subscribe(ctx, func(userID int64, eventType EventType, payload map[string]interface{}) {
		select {
		case got <- eventType:
		default:
		}
	})

	// 等待订阅建立
	time.Sleep(200 * time.Millisecond)
	t.Cleanup(func() {
		client.Del(context.Background(), pollKeyPrefix+"900002", pollSeqKeyPrefix+"900002")
	})
	if err := bus.Publish(900002, EventHabitCompleted, nil); err != nil {
		t.Fatalf("发布失败: %v", err)
	}

	select {
	case ev := <-got:
		if ev != EventHabitCompleted {
			t.Fatalf("事件类型不匹配: %s", ev)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("订阅方未收到事件")
	}
}
