import React, { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import type { MedalItem } from '@/api/achievementApi';
import { CATEGORY_THEME } from '@/types/achievement';
import { useSemanticColors } from '@/styles/useThemedStyles';
import { useMedalWallStyles } from '../styles';

function formatDate(isoString?: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const md = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return `${date.getFullYear()}-${md} 获得`;
}

interface MedalCardItemProps {
  medal: MedalItem;
}

export function MedalCardItem({ medal }: MedalCardItemProps) {
  const c = useSemanticColors();
  const styles = useMedalWallStyles();

  const { isUnlocked, isNew, category } = medal;
  const theme = CATEGORY_THEME[category];
  const glow = useSharedValue(0);

  // 新勋章呼吸光效
  useEffect(() => {
    glow.value = isNew
      ? withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.cubic) }), -1, true)
      : 0;
  }, [isNew, glow]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: 0.85 + glow.value * 0.15,
    transform: [{ scale: 0.95 + glow.value * 0.12 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.15 + glow.value * 0.25,
    transform: [{ scale: 1 + glow.value * 0.06 }],
  }));

  return (
    <View style={styles.card}>
      {isNew && isUnlocked ? (
        <Animated.View
          style={[styles.glowRing, { backgroundColor: theme.accent }, glowStyle]}
        />
      ) : null}

      <View style={[styles.medalCircle, { backgroundColor: isUnlocked ? theme.bg : c.border }]}>
        <View
          style={[
            styles.medalInner,
            { backgroundColor: isUnlocked ? theme.accent : c.segmentBg },
          ]}
        >
          <Text style={styles.medalIcon}>{isUnlocked ? medal.icon : '🔒'}</Text>
        </View>
      </View>

      <Text style={[styles.medalName, !isUnlocked && styles.medalNameLocked]} numberOfLines={2}>
        {medal.name}
      </Text>

      {isUnlocked ? (
        <Text style={styles.unlockDate} numberOfLines={1}>
          {formatDate(medal.unlockDate)}
        </Text>
      ) : (
        <Text style={styles.lockHint} numberOfLines={1}>
          {medal.unlockCondition || '继续努力'}
        </Text>
      )}

      <View style={[styles.categoryTag, { backgroundColor: theme.bg }]}>
        <Text style={[styles.categoryTagText, { color: theme.accent }]}>{theme.label}</Text>
      </View>

      {isNew && isUnlocked ? (
        <Animated.View style={[styles.newBadge, badgeStyle]}>
          <Text style={styles.newText}>NEW</Text>
        </Animated.View>
      ) : null}
    </View>
  );
}
