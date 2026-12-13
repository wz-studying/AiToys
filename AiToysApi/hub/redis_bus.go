package hub

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"time"

	"aitoys/aitoysapi/manage/config"

	"github.com/redis/go-redis/v9"
)

// 跨实例事件通道与轮询日志键。
const (
	// eventChannel 跨实例广播频道，各实例订阅后投递到本地连接。
	eventChannel = "ws:events"
	// pollKeyPrefix 轮询日志：ws:poll:<uid> 为 ZSET，member 为事件 JSON，score 为序号。
	pollKeyPrefix = "ws:poll:"
	// pollSeqKeyPrefix 每用户序号计数器。
	pollSeqKeyPrefix = "ws:pollseq:"
)

func pollTTL() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.PollTTLSeconds) * time.Second
}

// pollRetry 长轮询空转间隔，由配置提供。
func pollRetry() time.Duration {
	return time.Duration(config.GetConfigManager().LimitsConfig.PollRetryMs) * time.Millisecond
}

// crossInstanceEvent 跨实例事件报文。
type crossInstanceEvent struct {
	UserID  int64                  `json:"uid"`
	Type    EventType              `json:"type"`
	Payload map[string]interface{} `json:"payload,omitempty"`
}

// RedisBus 跨实例事件总线与共享轮询日志。
type RedisBus struct {
	client *redis.Client
}

// NewRedisBus 创建 Redis 事件总线。
func NewRedisBus(client *redis.Client) *RedisBus {
	return &RedisBus{client: client}
}

// Publish 将事件发布到其他实例，并写入共享轮询日志。
func (b *RedisBus) Publish(userID int64, eventType EventType, payload map[string]interface{}) error {
	raw, err := json.Marshal(crossInstanceEvent{UserID: userID, Type: eventType, Payload: payload})
	if err != nil {
		return err
	}
	ctx := context.Background()
	if err := b.appendPollEvent(ctx, userID, eventType, payload); err != nil {
		return err
	}
	return b.client.Publish(ctx, eventChannel, raw).Err()
}

// Subscribe 订阅跨实例事件，收到后回调 onEvent。
func (b *RedisBus) Subscribe(ctx context.Context, onEvent func(userID int64, eventType EventType, payload map[string]interface{})) {
	sub := b.client.Subscribe(ctx, eventChannel)
	defer sub.Close()

	ch := sub.Channel()
	for {
		select {
		case <-ctx.Done():
			return
		case msg, ok := <-ch:
			if !ok {
				return
			}
			var ev crossInstanceEvent
			if err := json.Unmarshal([]byte(msg.Payload), &ev); err != nil {
				continue
			}
			onEvent(ev.UserID, ev.Type, ev.Payload)
		}
	}
}

// appendPollEvent 追加事件到共享轮询日志（ZSET 按序号排序）。
func (b *RedisBus) appendPollEvent(ctx context.Context, userID int64, eventType EventType, payload map[string]interface{}) error {
	seqKey := pollSeqKeyPrefix + strconv.FormatInt(userID, 10)
	seq, err := b.client.Incr(ctx, seqKey).Result()
	if err != nil {
		return err
	}
	b.client.Expire(ctx, seqKey, pollTTL())

	entry, err := json.Marshal(storedEvent{Seq: seq, Type: eventType, Payload: payload})
	if err != nil {
		return err
	}
	pollKey := pollKeyPrefix + strconv.FormatInt(userID, 10)
	pipe := b.client.TxPipeline()
	pipe.ZAdd(ctx, pollKey, redis.Z{Score: float64(seq), Member: entry})
	pipe.ZRemRangeByScore(ctx, pollKey, "-inf", fmt.Sprintf("(%d", seq-int64(pollEventLimit())))
	pipe.Expire(ctx, pollKey, pollTTL())
	_, err = pipe.Exec(ctx)
	return err
}

// Poll 拉取 last 之后的事件，无事件时最多等待 wait。
func (b *RedisBus) Poll(ctx context.Context, userID, last int64, wait time.Duration) ([]storedEvent, int64, error) {
	pollKey := pollKeyPrefix + strconv.FormatInt(userID, 10)
	seqKey := pollSeqKeyPrefix + strconv.FormatInt(userID, 10)

	deadline := time.Now().Add(wait)
	for {
		seq, _ := b.client.Get(ctx, seqKey).Int64()
		raws, err := b.client.ZRangeByScore(ctx, pollKey, &redis.ZRangeBy{
			Min: fmt.Sprintf("(%d", last),
			Max: "+inf",
		}).Result()
		if err != nil {
			return nil, last, err
		}
		if len(raws) > 0 {
			events := make([]storedEvent, 0, len(raws))
			for _, raw := range raws {
				var e storedEvent
				if err := json.Unmarshal([]byte(raw), &e); err == nil {
					events = append(events, e)
				}
			}
			return events, seq, nil
		}
		if time.Now().After(deadline) {
			return nil, last, nil
		}
		select {
		case <-ctx.Done():
			return nil, last, ctx.Err()
		case <-time.After(pollRetry()):
		}
	}
}
