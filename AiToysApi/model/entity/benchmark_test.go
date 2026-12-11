package entity_test

import (
	"testing"

	"aitoys/aitoysapi/model/entity"
)

// BenchmarkIntArrayValue 基准测试：整数数组序列化。
func BenchmarkIntArrayValue(b *testing.B) {
	arr := entity.IntArray{0, 1, 2, 3, 4, 5, 6}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		if _, err := arr.Value(); err != nil {
			b.Fatalf("序列化失败: %v", err)
		}
	}
}

// BenchmarkIntArrayScan 基准测试：整数数组反序列化。
func BenchmarkIntArrayScan(b *testing.B) {
	raw := []byte("{1,2,3,4,5,6}")

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		var arr entity.IntArray
		if err := arr.Scan(raw); err != nil {
			b.Fatalf("反序列化失败: %v", err)
		}
	}
}

// BenchmarkEmotionTypeDesc 基准测试：情绪类型描述查找。
func BenchmarkEmotionTypeDesc(b *testing.B) {
	types := []entity.EmotionType{
		entity.EmotionTypeHappy,
		entity.EmotionTypeCalm,
		entity.EmotionTypeSad,
		entity.EmotionTypeAngry,
		entity.EmotionTypeFear,
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		for _, t := range types {
			_ = t.Desc()
		}
	}
}

// BenchmarkEmotionColorGetByEmotionType 基准测试：情绪到颜色映射。
func BenchmarkEmotionColorGetByEmotionType(b *testing.B) {
	types := []entity.EmotionType{
		entity.EmotionTypeHappy,
		entity.EmotionTypeCalm,
		entity.EmotionTypeSad,
		entity.EmotionTypeAngry,
		entity.EmotionTypeFear,
	}

	b.ReportAllocs()
	b.ResetTimer()

	for i := 0; i < b.N; i++ {
		for _, t := range types {
			_ = entity.EmotionColorGreen.GetByEmotionType(t)
		}
	}
}
