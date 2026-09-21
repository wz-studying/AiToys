/**
 * 通用页面头部组件
 * 支持返回按钮、自定义右侧内容
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/theme';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  rightComponent?: React.ReactNode;
  background?: string;
}

export function Header({
  title,
  showBack = false,
  onBack,
  rightComponent,
  background = theme.colors.primary,
}: HeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor={background} />
      <View style={[styles.container, { backgroundColor: background, paddingTop: insets.top }]}>
        <View style={styles.content}>
          {/* 左侧 */}
          <View style={styles.left}>
            {showBack && onBack && (
              <TouchableOpacity style={styles.backButton} onPress={onBack} hitSlop={8}>
                <Text style={styles.backIcon}>‹</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* 标题 */}
          <Text style={styles.title} numberOfLines={1}>{title}</Text>

          {/* 右侧 */}
          <View style={styles.right}>{rightComponent}</View>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  content: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  left: {
    width: 44,
    alignItems: 'flex-start',
  },
  backButton: {
    padding: 4,
  },
  backIcon: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '300',
    lineHeight: 32,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  right: {
    width: 44,
    alignItems: 'flex-end',
  },
});
