/**
 * ThemeSettingScreen.tsx - 主题设置页面
 *
 * 功能：
 * 1. 单选四个主题模式：跟随系统、浅色、深色、按时间自动
 * 2. 按时间自动模式下显示两个数字输入框
 * 3. 简单输入校验（0-23）
 * 4. 使用 ThemeContext 保存配置
 *
 * @author AiToys Team
 * @date 2026-08-12
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, ThemeMode, themes } from '@/contexts/ThemeContext';

// ============================================================
// 类型定义
// ============================================================

interface ThemeOption {
  key: ThemeMode;
  title: string;
  description: string;
  icon: string;
}

// ============================================================
// 常量
// ============================================================

/** 主题模式选项 */
const THEME_OPTIONS: ThemeOption[] = [
  {
    key: 'system',
    title: '跟随系统',
    description: '自动匹配手机系统的深色/浅色模式',
    icon: '📱',
  },
  {
    key: 'light',
    title: '浅色模式',
    description: '始终使用浅色主题',
    icon: '☀️',
  },
  {
    key: 'dark',
    title: '深色模式',
    description: '始终使用深色主题，适合夜间使用',
    icon: '🌙',
  },
  {
    key: 'auto-time',
    title: '按时间自动切换',
    description: '白天浅色，夜间深色',
    icon: '🕐',
  },
];

// ============================================================
// 组件
// ============================================================

export default function ThemeSettingScreen() {
  // ---- Hooks ----
  const { theme, mode, autoTimeConfig, setMode, setAutoTimeConfig, isLoading } =
    useTheme();

  // ---- 本地状态 ----
  const [selectedMode, setSelectedMode] = useState<ThemeMode>(mode);
  const [startHour, setStartHour] = useState(String(autoTimeConfig.startHour));
  const [endHour, setEndHour] = useState(String(autoTimeConfig.endHour));
  const [hasChanges, setHasChanges] = useState(false);

  // ---- 同步外部状态到本地 ----
  useEffect(() => {
    setSelectedMode(mode);
  }, [mode]);

  useEffect(() => {
    setStartHour(String(autoTimeConfig.startHour));
    setEndHour(String(autoTimeConfig.endHour));
  }, [autoTimeConfig.startHour, autoTimeConfig.endHour]);

  // ---- 样式变量 ----
  const isDark = theme.isDark;
  const colors = theme.colors;

  // ============================================================
  // 事件处理
  // ============================================================

  /**
   * 模式选择
   */
  const handleModeSelect = useCallback((key: ThemeMode) => {
    setSelectedMode(key);
    setHasChanges(true);
  }, []);

  /**
   * 开始时间输入变化
   */
  const handleStartHourChange = useCallback((text: string) => {
    // 只允许数字
    const numericText = text.replace(/[^0-9]/g, '');
    setStartHour(numericText);
    setHasChanges(true);
  }, []);

  /**
   * 结束时间输入变化
   */
  const handleEndHourChange = useCallback((text: string) => {
    // 只允许数字
    const numericText = text.replace(/[^0-9]/g, '');
    setEndHour(numericText);
    setHasChanges(true);
  }, []);

  /**
   * 保存配置
   */
  const handleSave = useCallback(async () => {
    try {
      // 验证并解析小时值
      let parsedStartHour = parseInt(startHour, 10);
      let parsedEndHour = parseInt(endHour, 10);

      // 非法值回退到默认值
      if (isNaN(parsedStartHour) || parsedStartHour < 0 || parsedStartHour > 23) {
        parsedStartHour = 7;
        setStartHour('7');
      }
      if (isNaN(parsedEndHour) || parsedEndHour < 0 || parsedEndHour > 23) {
        parsedEndHour = 19;
        setEndHour('19');
      }

      // 特殊验证：开始时间和结束时间不能相同
      if (parsedStartHour === parsedEndHour) {
        Alert.alert('时间设置无效', '浅色开始时间和深色开始时间不能相同');
        return;
      }

      // 保存模式
      if (selectedMode !== mode) {
        await setMode(selectedMode);
      }

      // 如果是 auto-time 模式，保存时间配置
      if (selectedMode === 'auto-time') {
        await setAutoTimeConfig(parsedStartHour, parsedEndHour);
      }

      setHasChanges(false);
      Alert.alert('保存成功', '主题设置已更新');
    } catch (error) {
      console.error('[ThemeSetting] Save failed:', error);
      Alert.alert('保存失败', '请重试');
    }
  }, [selectedMode, mode, startHour, endHour, setMode, setAutoTimeConfig]);

  /**
   * 重置为默认
   */
  const handleReset = useCallback(() => {
    Alert.alert(
      '重置设置',
      '确定要恢复默认设置吗？',
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: async () => {
            setSelectedMode('system');
            setStartHour('7');
            setEndHour('19');
            setHasChanges(true);
            await setMode('system');
            await setAutoTimeConfig(7, 19);
            setHasChanges(false);
          },
        },
      ]
    );
  }, [setMode, setAutoTimeConfig]);

  // ============================================================
  // 渲染
  // ============================================================

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          加载中...
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['bottom']}
    >
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* 页面标题 */}
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              主题设置
            </Text>
            <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
              选择你喜欢的主题模式
            </Text>
          </View>

          {/* 当前预览 */}
          <View
            style={[
              styles.previewCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>
              当前主题预览
            </Text>
            <View style={styles.previewContent}>
              <View
                style={[
                  styles.previewCardInner,
                  { backgroundColor: colors.background },
                ]}
              >
                <View
                  style={[
                    styles.previewButton,
                    { backgroundColor: colors.primary },
                  ]}
                >
                  <Text style={styles.previewButtonText}>按钮</Text>
                </View>
                <Text style={[styles.previewText, { color: colors.text }]}>
                  正文文字
                </Text>
                <Text
                  style={[styles.previewTextSecondary, { color: colors.textSecondary }]}
                >
                  次要文字
                </Text>
              </View>
            </View>
          </View>

          {/* 模式选择 */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              主题模式
            </Text>

            {THEME_OPTIONS.map((option) => {
              const isSelected = selectedMode === option.key;
              return (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.optionCard,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? '#1e3a5f'
                          : '#dbeafe'
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                  onPress={() => handleModeSelect(option.key)}
                  activeOpacity={0.7}
                >
                  <View style={styles.optionLeft}>
                    <Text style={styles.optionIcon}>{option.icon}</Text>
                    <View style={styles.optionTextContainer}>
                      <Text
                        style={[
                          styles.optionTitle,
                          {
                            color: isSelected ? colors.primary : colors.text,
                          },
                        ]}
                      >
                        {option.title}
                      </Text>
                      <Text
                        style={[
                          styles.optionDescription,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {option.description}
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.radioOuter,
                      { borderColor: isSelected ? colors.primary : colors.border },
                    ]}
                  >
                    {isSelected && (
                      <View
                        style={[
                          styles.radioInner,
                          { backgroundColor: colors.primary },
                        ]}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* 自动时间设置 */}
          {selectedMode === 'auto-time' && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                自动切换时间
              </Text>
              <Text
                style={[styles.sectionHint, { color: colors.textSecondary }]}
              >
                设置白天和夜间模式的切换时间
              </Text>

              <View style={styles.timeInputContainer}>
                {/* 浅色开始时间 */}
                <View
                  style={[
                    styles.timeInputCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.timeInputLabel, { color: colors.text }]}>
                    🌅 浅色开始时间
                  </Text>
                  <View style={styles.timeInputRow}>
                    <TextInput
                      style={[
                        styles.timeInput,
                        {
                          backgroundColor: colors.background,
                          color: colors.text,
                          borderColor: colors.border,
                        },
                      ]}
                      value={startHour}
                      onChangeText={handleStartHourChange}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="7"
                      placeholderTextColor={colors.textTertiary}
                    />
                    <Text style={[styles.timeInputSuffix, { color: colors.textSecondary }]}>
                      时
                    </Text>
                  </View>
                  <Text
                    style={[styles.timeInputHint, { color: colors.textSecondary }]}
                  >
                    例如：设置为 7，则 7:00 开始使用浅色模式
                  </Text>
                </View>

                {/* 深色开始时间 */}
                <View
                  style={[
                    styles.timeInputCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.timeInputLabel, { color: colors.text }]}>
                    🌙 深色开始时间
                  </Text>
                  <View style={styles.timeInputRow}>
                    <TextInput
                      style={[
                        styles.timeInput,
                        {
                          backgroundColor: colors.background,
                          color: colors.text,
                          borderColor: colors.border,
                        },
                      ]}
                      value={endHour}
                      onChangeText={handleEndHourChange}
                      keyboardType="number-pad"
                      maxLength={2}
                      placeholder="19"
                      placeholderTextColor={colors.textTertiary}
                    />
                    <Text style={[styles.timeInputSuffix, { color: colors.textSecondary }]}>
                      时
                    </Text>
                  </View>
                  <Text
                    style={[styles.timeInputHint, { color: colors.textSecondary }]}
                  >
                    例如：设置为 19，则 19:00 开始使用深色模式
                  </Text>
                </View>
              </View>

              {/* 时间说明 */}
              <View
                style={[
                  styles.timeExplanation,
                  {
                    backgroundColor: isDark ? '#1e1e1e' : '#fffbeb',
                    borderColor: isDark ? colors.border : '#fef3c7',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.timeExplanationTitle,
                    { color: isDark ? '#fbbf24' : '#b45309' },
                  ]}
                >
                  💡 说明
                </Text>
                <Text
                  style={[
                    styles.timeExplanationText,
                    { color: isDark ? colors.textSecondary : '#92400e' },
                  ]}
                >
                  浅色模式：{startHour}:00 - {endHour}:00（当前设置）{'n'}
                  深色模式：{endHour}:00 - 次日 {startHour}:00
                </Text>
              </View>
            </View>
          )}

          {/* 底部间距 */}
          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* 底部按钮 */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.resetButton,
              { borderColor: colors.border },
            ]}
            onPress={handleReset}
            activeOpacity={0.7}
          >
            <Text style={[styles.resetButtonText, { color: colors.textSecondary }]}>
              恢复默认
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.saveButton,
              {
                backgroundColor: hasChanges ? colors.primary : colors.textTertiary,
              },
            ]}
            onPress={handleSave}
            activeOpacity={0.7}
            disabled={!hasChanges}
          >
            <Text style={styles.saveButtonText}>
              {hasChanges ? '保存设置' : '已保存'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ============================================================
// 样式
// ============================================================

const styles = StyleSheet.create({
  // 容器
  container: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
  },

  // 头部
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
  },

  // 预览卡片
  previewCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
  },
  previewLabel: {
    fontSize: 12,
    marginBottom: 12,
  },
  previewContent: {
    alignItems: 'center',
  },
  previewCardInner: {
    width: '100%',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  previewButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 12,
  },
  previewButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  previewText: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  previewTextSecondary: {
    fontSize: 12,
  },

  // 模式选择
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionHint: {
    fontSize: 13,
    marginBottom: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionIcon: {
    fontSize: 28,
    marginRight: 14,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 13,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },

  // 时间输入
  timeInputContainer: {
    marginBottom: 16,
  },
  timeInputCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
  },
  timeInputLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 10,
  },
  timeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeInput: {
    width: 70,
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  timeInputSuffix: {
    fontSize: 15,
    marginLeft: 10,
  },
  timeInputHint: {
    fontSize: 12,
    marginTop: 8,
  },
  timeExplanation: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  timeExplanationTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  timeExplanationText: {
    fontSize: 13,
    lineHeight: 20,
  },

  // 底部
  bottomSpacer: {
    height: 100,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
  },
  resetButton: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  resetButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  saveButton: {
    flex: 2,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default ThemeSettingScreen;
