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
import { useTheme } from '@/hooks/useTheme';
import { boxShadowOf } from '@/styles/shadow';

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
  elevated = true,
}: CardProps) {
  const theme = useTheme();
  const paddingValue = paddingMap[padding];

  const cardStyle: ViewStyle = {
    backgroundColor: theme.theme.colors.surface,
    borderRadius: 12,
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
    boxShadow: boxShadowOf({ y: 2, blur: 8, color: '#000', opacity: 0.08 }),
    elevation: 3,
  },
});
