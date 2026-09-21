/**
 * ThemeSettings.tsx - 主题设置页面
 * 适配 ThemeContext.js 重构后的新 API
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Switch,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '@/contexts/themeContext';

// ============================================================
// 主题模式选项
// ============================================================

const MODE_OPTIONS = [
  { value: 'system', label: '跟随系统', icon: '📱', description: '自动匹配手机系统的深色/浅色模式' },
  { value: 'light', label: '浅色模式', icon: '☀️', description: '始终使用浅色主题' },
  { value: 'dark', label: '深色模式', icon: '🌙', description: '始终使用深色主题，适合夜间使用' },
];

// ============================================================
// 子组件：主题预览
// ============================================================

function ThemePreview({ theme, effectiveTheme }) {
  const { colors } = theme;
  return (
    <View style={[styles.previewCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>
        当前主题预览
      </Text>
      <View
        style={[
          styles.previewContent,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <View style={[styles.previewButton, { backgroundColor: colors.primary }]}>
          <Text style={styles.previewButtonText}>按钮</Text>
        </View>
        <Text style={[styles.previewText, { color: colors.text }]}>
          {effectiveTheme === 'dark' ? '🌙 深色模式' : '☀️ 浅色模式'}
        </Text>
        <Text style={[styles.previewTextSecondary, { color: colors.textSecondary }]}>
          正文文字
        </Text>
        <View style={[styles.previewDivider, { backgroundColor: colors.border }]} />
        <Text style={[styles.previewTertiary, { color: colors.textTertiary }]}>
          次要文字颜色
        </Text>
      </View>
    </View>
  );
}

// ============================================================
// 子组件：单选选项
// ============================================================

function RadioOption({ option, selected, onSelect, theme }) {
  const { colors } = theme;
  return (
    <TouchableOpacity
      style={[
        styles.optionCard,
        {
          backgroundColor: selected ? colors.primaryLight : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderWidth: selected ? 2 : 1,
        },
      ]}
      onPress={() => onSelect(option.value)}
      activeOpacity={0.7}
    >
      <View style={styles.optionLeft}>
        <Text style={styles.optionIcon}>{option.icon}</Text>
        <View style={styles.optionTextContainer}>
          <Text
            style={[
              styles.optionTitle,
              { color: selected ? colors.primary : colors.text },
            ]}
          >
            {option.label}
          </Text>
          <Text style={[styles.optionDescription, { color: colors.textSecondary }]}>
            {option.description}
          </Text>
        </View>
      </View>
      <View
        style={[
          styles.radioOuter,
          { borderColor: selected ? colors.primary : colors.border },
        ]}
      >
        {selected && (
          <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />
        )}
      </View>
    </TouchableOpacity>
  );
}

// ============================================================
// 子组件：小时输入框
// ============================================================

function HourInput({ label, value, onChange, theme }) {
  const { colors } = theme;
  const handleChange = (text) => {
    const filtered = text.replace(/[^0-9]/g, '');
    // 防止空字符串：用户清空输入框时保持原有值，不传空
    if (filtered.length === 0) {
      return;
    }
    if (filtered.length <= 2) {
      onChange(filtered);
    }
  };
  return (
    <View style={[styles.hourInputCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.hourInputLabel, { color: colors.text }]}>{label}</Text>
      <View style={styles.hourInputRow}>
        <TextInput
          style={[
            styles.hourInput,
            {
              color: colors.text,
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
          value={String(value ?? '')}
          onChangeText={handleChange}
          placeholder="0-23"
          placeholderTextColor={colors.textTertiary}
          keyboardType="number-pad"
          maxLength={2}
        />
        <Text style={[styles.hourInputSuffix, { color: colors.textSecondary }]}>时</Text>
      </View>
    </View>
  );
}

// ============================================================
// 主组件
// ============================================================

export default function ThemeSettingsScreen() {
  const router = useRouter();

  // ============================================================
  // 调试：先拿完整 ctx，输出所有字段
  // ============================================================
  const ctx = useTheme() as any;
  console.log('useTheme返回全部内容:', Object.keys(ctx));
  // Bug1: 解构字段必须与 ThemeContext.tsx contextValue 实际导出一致
  const {
    theme,
    realTheme,
    mode,
    isDark,
    isLoading,
    isReady,
    autoTimeConfig,
    setMode,
    setAutoTimeConfig,
    refreshTheme,
  } = ctx;

  // ============================================================
  // 调试渲染日志
  // ============================================================
  console.log('[ThemeSettings] 渲染:', {
    mode: mode,
    autoTimeConfig: autoTimeConfig,
    realTheme: realTheme,
    background: theme?.colors?.background,
  });

  // derived state
  const effectiveTheme = realTheme === 'dark' ? 'dark' : 'light';

  // colors 防御兜底
  const colors = theme?.colors ?? {
    background: '#ffffff',
    surface: '#f5f5f5',
    border: '#e5e5e5',
    text: '#1a1a1a',
    textSecondary: '#666666',
    textTertiary: '#999999',
    primary: '#2563eb',
    primaryLight: '#dbeafe',
  };

  // 配置兜底默认值
  const currentMode = mode ?? 'system';
  const currentAutoTimeSwitch = (autoTimeConfig?.startHour ?? 0) >= 0;
  const currentDarkStartHour = autoTimeConfig?.endHour ?? 20;
  const currentLightStartHour = autoTimeConfig?.startHour ?? 6;

  // ============================================================
  // 本地输入状态（受控组件）
  // ============================================================
  const [localDarkHour, setLocalDarkHour] = useState(String(currentDarkStartHour));
  const [localLightHour, setLocalLightHour] = useState(String(currentLightStartHour));

  // 同步外部状态到本地
  useEffect(() => {
    const darkH = autoTimeConfig?.endHour ?? 20;
    setLocalDarkHour(String(darkH));
  }, [autoTimeConfig?.endHour]);

  useEffect(() => {
    const lightH = autoTimeConfig?.startHour ?? 6;
    setLocalLightHour(String(lightH));
  }, [autoTimeConfig?.startHour]);

  // ============================================================
  // 切换模式
  // ============================================================
  const handleModeSelect = useCallback(
    (mode: string) => {
      console.log('[ThemeSettings] handleModeSelect 触发:', { mode });
      try {
        const validModes = ['system', 'light', 'dark'];
        if (!validModes.includes(mode)) {
          console.warn('[ThemeSettings] handleModeSelect 非法 mode:', mode);
          return;
        }
        // Bug1: 使用 ThemeContext 实际提供的 setMode，不能用不存在的 updateThemeConfig
        if (typeof setMode === 'function') {
          setMode(mode as 'system' | 'light' | 'dark');
          console.log('[ThemeSettings] handleModeSelect -> setMode(', mode, ') 完成');
        } else {
          console.warn('[ThemeSettings] setMode 不是函数，context:', Object.keys(ctx));
        }
      } catch (error) {
        console.error('[ThemeSettings] handleModeSelect 异常:', error);
        Alert.alert('切换模式失败', String(error));
      }
    },
    [setMode, ctx]
  );

  // ============================================================
  // 切换自动时间开关
  // ============================================================
  const handleToggleAutoTime = useCallback(
    (value: boolean) => {
      console.log('[ThemeSettings] handleToggleAutoTime 触发:', { value });
      try {
        // Bug1: 开关切换通过设置固定小时实现，使用 setAutoTimeConfig
        if (typeof setAutoTimeConfig === 'function') {
          const darkHour = 20;
          const lightHour = 6;
          setAutoTimeConfig(darkHour, lightHour);
          console.log('[ThemeSettings] handleToggleAutoTime -> setAutoTimeConfig(', darkHour, ',', lightHour, ') 完成');
        } else {
          console.warn('[ThemeSettings] setAutoTimeConfig 不是函数');
        }
      } catch (error) {
        console.error('[ThemeSettings] handleToggleAutoTime 异常:', error);
        Alert.alert('切换开关失败', String(error));
      }
    },
    [setAutoTimeConfig]
  );

  // ============================================================
  // 保存时间设置
  // ============================================================
  const handleSaveHours = useCallback(() => {
    console.log('[ThemeSettings] handleSaveHours 触发!');
    try {
      // 1. 来源：localDarkHour/localLightHour 是 TextInput 的受控状态
      //    TextInput 经 HourInput.handleChange 过滤，只保留数字字符，最多2位
      //    初始值来自 autoTimeConfig.endHour / autoTimeConfig.startHour，兜底 20 / 6
      // 2. dh=0 lh=0 根因：autoTimeConfig.startHour/endHour 读到了 persisted storage 中的 "0"
      //    （用户曾输入 0，或 storage 未初始化时键存在但值为空字符串被 parseInt 转为 NaN 后兜底）
      //    HourInput 的 keyboardType="number-pad"，允许空字符串（用户清空输入框）
      //    空字符串 parseInt → NaN → isNaN 检查已覆盖
      //    但 autoTimeConfig 的 startHour/endHour 本身为 0 时无法区分「用户设的 0」和「未设置」
      const dh = parseInt(localDarkHour || 'NaN', 10);
      const lh = parseInt(localLightHour || 'NaN', 10);

      // 3. 基础合法性：范围 0-23
      if (isNaN(dh) || dh < 0 || dh > 23) {
        Alert.alert('时间错误', '深色开始小时请输入 0-23 之间的整数');
        return;
      }
      if (isNaN(lh) || lh < 0 || lh > 23) {
        Alert.alert('时间错误', '浅色开始小时请输入 0-23 之间的整数');
        return;
      }

      // 4. 业务校验：不允许 darkHour === lightHour，两个时间不能完全一样
      //    否则无法区分深色/浅色的切换边界
      if (dh === lh) {
        Alert.alert('时间冲突', '深色开始时间和浅色开始时间不能相同，请修改其中一个');
        return;
      }

      console.log('[ThemeSettings] handleSaveHours -> setAutoTimeConfig(', dh, ',', lh, ')');
      if (typeof setAutoTimeConfig === 'function') {
        setAutoTimeConfig(dh, lh);
        console.log('[ThemeSettings] handleSaveHours 完成');
        Alert.alert('保存成功', '自动切换小时已更新\n深色: ' + dh + ':00 - ' + lh + ':00\n浅色: ' + lh + ':00 - ' + dh + ':00');
      } else {
        console.warn('[ThemeSettings] setAutoTimeConfig 不是函数');
        Alert.alert('保存失败', '主题设置函数不可用');
      }
    } catch (error) {
      console.error('[ThemeSettings] handleSaveHours 异常:', error);
      Alert.alert('保存失败', String(error));
    }
  }, [localDarkHour, localLightHour, setAutoTimeConfig]);

  // ============================================================
  // 重置默认
  // ============================================================
  const handleReset = useCallback(() => {
    console.log('[ThemeSettings] handleReset 触发!');
    try {
      Alert.alert('重置设置', '确定要恢复默认主题设置吗？', [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          onPress: () => {
            console.log('[ThemeSettings] handleReset -> setMode(system) + setAutoTimeConfig(20, 6)');
            // 使用实际 context 函数重置到默认值
            if (typeof setMode === 'function') {
              setMode('system');
            }
            if (typeof setAutoTimeConfig === 'function') {
              setAutoTimeConfig(20, 6);
            }
            console.log('[ThemeSettings] handleReset 完成');
          },
        },
      ]);
    } catch (error) {
      console.error('[ThemeSettings] handleReset 异常:', error);
      Alert.alert('重置失败', String(error));
    }
  }, [setMode, setAutoTimeConfig]);

  // ============================================================
  // 渲染
  // ============================================================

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
          {/* 页面标题 + 返回按钮 */}
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()} hitSlop={8}>
              <Text style={[styles.backButtonText, { color: colors.primary }]}>{'‹'}</Text>
            </TouchableOpacity>
            <View style={styles.header}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>主题设置</Text>
              <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
                选择你喜欢的主题模式
              </Text>
            </View>
          </View>

          {/* 主题预览 */}
          <ThemePreview theme={theme} effectiveTheme={effectiveTheme} />

          {/* 主题模式选项 */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>主题模式</Text>
            {MODE_OPTIONS.map((option) => (
              <RadioOption
                key={option.value}
                option={option}
                selected={currentMode === option.value}
                onSelect={handleModeSelect}
                theme={theme}
              />
            ))}
          </View>

          {/* 自动时间切换区域 */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>自定义时间自动切换</Text>

            <View
              style={[
                styles.autoTimeCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: colors.text }]}>启用自动切换</Text>
                <Switch
                  value={currentAutoTimeSwitch}
                  onValueChange={handleToggleAutoTime}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={currentAutoTimeSwitch ? colors.primary : colors.textTertiary}
                />
              </View>
              <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                开启后，按自定义小时自动切换明暗，无需手动选择模式
              </Text>

              {currentAutoTimeSwitch && (
                <>
                  <View style={styles.hourInputsRow}>
                    <HourInput
                      label="深色开始"
                      value={localDarkHour}
                      onChange={setLocalDarkHour}
                      theme={theme}
                    />
                    <HourInput
                      label="浅色开始"
                      value={localLightHour}
                      onChange={setLocalLightHour}
                      theme={theme}
                    />
                  </View>

                  {/* 保存按钮 */}
                  <TouchableOpacity
                    style={[styles.saveButton, { backgroundColor: colors.primary }]}
                    onPress={handleSaveHours}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.saveButtonText}>保存时间设置</Text>
                  </TouchableOpacity>

                  {/* 临时红色调试按钮 */}
                  <TouchableOpacity
                    style={styles.debugRedButton}
                    onPress={handleSaveHours}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.debugRedButtonText}>
                      [调试] 保存时间设置(点击测试)
                    </Text>
                  </TouchableOpacity>

                  <Text style={[styles.timeExplanation, { color: colors.textSecondary }]}>
                    深色: {currentDarkStartHour}:00 - 次日 {currentLightStartHour}:00
                  </Text>
                </>
              )}
            </View>
          </View>

          {/* 底部间距 */}
          <View style={styles.bottomSpacer} />
        </ScrollView>

        {/* 底部按钮栏 */}
        <View
          style={[
            styles.footer,
            { backgroundColor: colors.background, borderTopColor: colors.border },
          ]}
        >
          <TouchableOpacity
            style={[styles.resetButton, { borderColor: colors.border }]}
            onPress={handleReset}
            activeOpacity={0.7}
          >
            <Text style={[styles.resetButtonText, { color: colors.textSecondary }]}>
              恢复默认
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveMainButton, { backgroundColor: colors.primary }]}
            onPress={handleSaveHours}
            activeOpacity={0.8}
          >
            <Text style={styles.saveMainButtonText}>保存设置</Text>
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
  container: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 180,
  },

  // 头部行（含返回按钮）
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  backButtonText: {
    fontSize: 32,
    fontWeight: '300',
    lineHeight: 34,
  },
  // 头部
  header: {
    flex: 1,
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

  // 预览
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
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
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
    fontWeight: '600',
    marginBottom: 4,
  },
  previewTextSecondary: {
    fontSize: 14,
    marginBottom: 8,
  },
  previewDivider: {
    height: 1,
    width: '80%',
    marginVertical: 8,
  },
  previewTertiary: {
    fontSize: 12,
  },

  // 选项
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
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

  // 自动切换
  autoTimeCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  hintText: {
    fontSize: 13,
    marginBottom: 8,
  },
  hourInputsRow: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 12,
  },
  hourInputCard: {
    flex: 1,
    marginHorizontal: 4,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  hourInputLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  hourInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hourInput: {
    width: 60,
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  hourInputSuffix: {
    fontSize: 14,
    marginLeft: 8,
  },

  // 保存按钮
  saveButton: {
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },

  // 临时红色调试按钮
  debugRedButton: {
    backgroundColor: '#dc2626',
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  debugRedButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },

  timeExplanation: {
    fontSize: 13,
    textAlign: 'center',
  },

  // 底部
  bottomSpacer: {
    height: 20,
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
  saveMainButton: {
    flex: 2,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveMainButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },

});
