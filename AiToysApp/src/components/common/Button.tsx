/**
 * 通用按钮组件
 */

import React from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'text';
  size?: 'small' | 'medium' | 'large';
  disabled?: boolean;
  loading?: boolean;
  /** 加载中显示的文本，默认"加载中..." */
  loadingText?: string;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  loadingText = '加载中...',
  icon,
  style,
  textStyle,
}) => {
  const isDisabled = disabled || loading;

  const containerStyle = [
    styles.base,
    styles[`${variant}Container`],
    styles[`${size}Container`],
    isDisabled && styles.disabledContainer,
    style,
  ];

  const labelStyle = [
    styles.label,
    styles[`${variant}Label`],
    styles[`${size}Label`],
    isDisabled && styles.disabledLabel,
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={containerStyle}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.7}
    >
      {loading ? (
        <View style={styles.content}>
          <ActivityIndicator
            color={variant === 'primary' ? '#fff' : '#007AFF'}
            size="small"
          />
          <Text style={labelStyle}>{loadingText}</Text>
        </View>
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={labelStyle}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  // Variant containers
  primaryContainer: {
    backgroundColor: '#007AFF',
  },
  secondaryContainer: {
    backgroundColor: '#F2F2F7',
  },
  outlineContainer: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  textContainer: {
    backgroundColor: 'transparent',
  },
  // Size containers
  smallContainer: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  mediumContainer: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  largeContainer: {
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  // Labels
  label: {
    fontWeight: '600',
  },
  primaryLabel: {
    color: '#FFFFFF',
  },
  secondaryLabel: {
    color: '#000000',
  },
  outlineLabel: {
    color: '#007AFF',
  },
  textLabel: {
    color: '#007AFF',
  },
  smallLabel: {
    fontSize: 14,
  },
  mediumLabel: {
    fontSize: 16,
  },
  largeLabel: {
    fontSize: 18,
  },
  // Disabled states
  disabledContainer: {
    opacity: 0.5,
  },
  disabledLabel: {
    color: '#999',
  },
});
