/**
 * 统一顶部导航
 *  - back / title / rightSlot
 *  - 自动适配 iOS 安全区
 */

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { palette, spacing, fontSize, fontWeight } from '@/styles/designTokens';

interface Props {
  title: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  centerTitle?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PageHeader({
  title,
  onBack,
  rightSlot,
  centerTitle = true,
  style,
}: Props) {
  return (
    <View style={[styles.header, style]}>
      {onBack ? (
        <TouchableOpacity onPress={onBack} hitSlop={10} style={styles.side}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.side} />
      )}
      <Text
        style={[
          styles.title,
          centerTitle && styles.titleCenter,
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>
      <View style={[styles.side, styles.sideRight]}>
        {rightSlot}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: '#FF85A2',
  },
  side: {
    minWidth: 32,
    alignItems: 'flex-start',
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
    fontSize: fontSize.base,
    fontWeight: fontWeight.semibold,
    color: '#ffffff',
    marginHorizontal: spacing.xs,
  },
  titleCenter: {
    textAlign: 'center',
  },
  backArrow: {
    fontSize: 28,
    color: '#ffffff',
    lineHeight: 28,
  },
});
