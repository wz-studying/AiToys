import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { SkeletonList } from '@/components/common/skeleton';
import type { EmotionRecord } from '@/api/habitApi';
import { useHomeStyles } from '../styles';

export interface EmotionMeta {
  emoji: string;
  label: string;
}

interface Props {
  meta: EmotionMeta | null;
  today: EmotionRecord | null;
  loading: boolean;
  onPress: () => void;
}

export function EmotionSection({ meta, today, loading, onPress }: Props) {
  const styles = useHomeStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>💭 今天小明心情怎么样？</Text>
      <TouchableOpacity
        style={[styles.emotionCard, meta ? styles.emotionCardFilled : styles.emotionCardEmpty]}
        onPress={onPress}
        activeOpacity={0.85}
      >
        {loading && !meta ? (
          <SkeletonList rows={1} rowHeight={40} />
        ) : meta ? (
          <>
            <Text style={styles.emotionEmoji}>{meta.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.emotionTitle}>今天的心情：{meta.label}</Text>
              <Text style={styles.emotionDesc} numberOfLines={1}>
                {today?.eventText || '点击查看或修改记录'}
              </Text>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.emotionEmoji}>💭</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.emotionTitle}>今天小明心情怎么样？</Text>
              <Text style={styles.emotionDesc}>来这里告诉小智今天的小心情吧～</Text>
            </View>
            <Text style={styles.emotionArrow}>›</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}
