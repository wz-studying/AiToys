import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import type { AchievementCategory } from '@/types/achievement';
import type { MedalItem } from '@/api/achievementApi';
import { useMedalWallStyles } from '../styles';

export const MEDAL_CATEGORIES: {
  key: AchievementCategory | 'all';
  label: string;
  emoji: string;
}[] = [
  { key: 'all', label: '全部', emoji: '🏆' },
  { key: 'habit', label: '习惯', emoji: '🌱' },
  { key: 'chat', label: '对话', emoji: '💬' },
  { key: 'emotion', label: '情绪', emoji: '❤️' },
  { key: 'milestone', label: '里程碑', emoji: '🏆' },
  { key: 'special', label: '特殊', emoji: '⭐' },
];

interface MedalCategoryBarProps {
  active: AchievementCategory | 'all';
  medals: MedalItem[];
  onChange: (key: AchievementCategory | 'all') => void;
}

export function MedalCategoryBar({ active, medals, onChange }: MedalCategoryBarProps) {
  const styles = useMedalWallStyles();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoryScroll}
      contentContainerStyle={styles.categoryContainer}
    >
      {MEDAL_CATEGORIES.map((cat) => (
        <TouchableOpacity
          key={cat.key}
          style={[styles.categoryChip, active === cat.key && styles.categoryChipActive]}
          onPress={() => onChange(cat.key)}
        >
          <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
          <Text
            style={[styles.categoryLabel, active === cat.key && styles.categoryLabelActive]}
          >
            {cat.label}
          </Text>
          {cat.key !== 'all' ? (
            <View
              style={[styles.categoryCount, active === cat.key && styles.categoryCountActive]}
            >
              <Text
                style={[
                  styles.categoryCountText,
                  active === cat.key && styles.categoryCountTextActive,
                ]}
              >
                {medals.filter((m) => m.category === cat.key).length}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
