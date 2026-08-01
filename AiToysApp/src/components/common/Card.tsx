/**
 * 通用卡片组件
 * 支持点击、阴影、自定义padding
 */

import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { theme } from '@/theme';

type PaddingSize = 'small' | 'medium' | 'large';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padding?: PaddingSize;
  background?: string;
  elevated?: boolean;
}

const paddingMap: Record<PaddingSize, number> = {
  small: 12,
  medium: 16,
  large: 20,
};

export function Card({
  children,
  style,
  onPress,
  padding = 'medium',
  background = theme.colors.cardBg,
  elevated = true,
}: CardProps) {
  const paddingValue = paddingMap[padding];

  const cardStyle: ViewStyle = {
    backgroundColor: background,
    borderRadius: theme.borderRadius.medium,
    padding: paddingValue,
    ...(elevated && styles.elevated),
  };

  if (onPress) {
    return (
      <TouchableOpacity
        style={[cardStyle, style]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  elevated: {
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 3,
  },
});
