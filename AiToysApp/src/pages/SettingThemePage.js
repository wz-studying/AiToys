/**
 * SettingThemePage.js - 主题设置页面（适配重构后的 ThemeContext）
 *
 * @deprecated 自 2026-08-17 起不再使用，仅作为历史存档保留，请勿引用。
 * 当前生效的主题设置页为：
 *   - src/app/ThemeSettings.tsx            (expo-router 页面)
 *   - src/components/ThemeSettingScreen.tsx (Stack 页面)
 *
 * 本文件未删除原因：保留本地备份以防回滚需求，请勿在路由中引用。
 * 文件内仍可独立创建 ThemeProvider 形成孤岛子树，但与 _layout.tsx 包裹的
 * 全局 ThemeProvider 完全脱节，状态无法跨页面同步。
 *
 * 统一导入入口改为：
 *   import { useTheme, useThemeColors } from '@/hooks/use-theme';
 *
 * @deprecated 2026-08-17
 */
 * 禁止直接读取 themeConfig.mode 做样式判断。
 *
 * ============================================================
 * 【重要】使用 useTheme 示例
 * ============================================================
 *
 * import { useTheme } from '../contexts/ThemeContext';
 *
 * function MyComponent() {
 *   const { theme, effectiveTheme, themeConfig, setMode } = useTheme();
 *   return (
 *     <View style={{ backgroundColor: theme.colors.background }}>
 *       <Text style={{ color: theme.colors.text }}>Hello</Text>
 *     </View>
 *   );
 * }
 *
 * ============================================================
 * 排错检查清单：
 * ============================================================
 * 1. 控制台查看日志，确认打印 [SettingThemePage] 渲染
 * 2. ThemeProvider 必须包裹整个应用，本页面必须在 Provider 内部
 * 3. 业务页面颜色全部读取 theme.colors，禁止写死 #xxx 颜色
 *
 * @author AiToys Team
 * @date 2026-08-13
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  TextInput,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

// ============================================================
// 主题模式选项
// ============================================================

const MODE_OPTIONS = [
  { value: 'system', label: '跟随系统', icon: '⚙️' },
  { value: 'light', label: '浅色模式', icon: '☀️' },
  { value: 'dark', label: '深色模式', icon: '🌙' },
];

// ============================================================
// 子组件：主题预览
// ============================================================

function ThemePreview({ theme, effectiveTheme }) {
  const { colors } = theme;
  return (
    <View style={[styles.previewContainer, { backgroundColor: colors.surface }]}>
      <Text style={[styles.previewTitle, { color: colors.textSecondary }]}>
        主题预览
      </Text>
      <View
        style={[
          styles.previewCard,
          { backgroundColor: colors.background, borderColor: colors.border },
        ]}
      >
        <View style={[styles.previewButton, { backgroundColor: colors.primary }]}>
          <Text style={styles.previewButtonText}>按钮</Text>
        </View>
        <Text style={[styles.previewMainText, { color: colors.text }]}>
          {effectiveTheme === 'dark' ? '🌙 深色模式' : '☀️ 浅色模式'}
        </Text>
        <Text style={[styles.previewSubText, { color: colors.textSecondary }]}>
          正文文字颜色
        </Text>
        <View style={[styles.previewDivider, { backgroundColor: colors.border }]} />
        <Text style={[styles.previewTertiaryText, { color: colors.textTertiary }]}>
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
        styles.optionContainer,
        {
          backgroundColor: selected ? colors.primaryLight : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          borderWidth: selected ? 2 : 1,
        },
      ]}
      onPress={() => onSelect(option.value)}
      activeOpacity={0.7}
    >
      <Text style={styles.optionIcon}>{option.icon}</Text>
      <Text
        style={[
          styles.optionLabel,
          { color: selected ? colors.primary : colors.text },
        ]}
      >
        {option.label}
      </Text>
      <View
        style={[
          styles.radioCircle,
          { borderColor: selected ? colors.primary : colors.textTertiary },
        ]}
      >
        {selected && (
          <View
            style={[styles.radioInner, { backgroundColor: colors.primary }]}
          />
        )}
      </View>
    </TouchableOpacity>
  );
}

// ============================================================
// 子组件：小时输入
// ============================================================

function HourInput({ label, value, onChange, theme }) {
  const { colors } = theme;
  const handleChange = (text) => {
    const filtered = text.replace(/[^0-9]/g, '');
    if (filtered.length <= 2) {
      onChange(filtered);
    }
  };
  return (
    <View style={styles.hourInputContainer}>
      <Text style={[styles.hourLabel, { color: colors.text }]}>{label}</Text>
      <TextInput
        style={[
          styles.hourInput,
          {
            color: colors.text,
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}
        value={String(value)}
        onChangeText={handleChange}
        placeholder="0-23"
        placeholderTextColor={colors.textTertiary}
        keyboardType="number-pad"
        maxLength={2}
      />
    </View>
  );
}

// ============================================================
// 主组件
// ============================================================

export function SettingThemePage({ onClose }) {
  const {
    theme,
    effectiveTheme,
    themeConfig,
    updateThemeConfig,
    resetThemeConfig,
  } = useTheme();

  // 调试日志
  console.log('[SettingThemePage] 渲染:', {
    mode: themeConfig.mode,
    autoTimeSwitch: themeConfig.autoTimeSwitch,
    effectiveTheme,
    background: theme.colors.background,
  });

  const { colors } = theme;

  // 本地输入状态（autoTime 小时）
  const [localDarkHour, setLocalDarkHour] = useState(String(themeConfig.darkStartHour));
  const [localLightHour, setLocalLightHour] = useState(String(themeConfig.lightStartHour));

  // 同步外部状态
  useEffect(() => {
    setLocalDarkHour(String(themeConfig.darkStartHour));
  }, [themeConfig.darkStartHour]);

  useEffect(() => {
    setLocalLightHour(String(themeConfig.lightStartHour));
  }, [themeConfig.lightStartHour]);

  // ============================================================
  // 事件处理
  // ============================================================

  const handleModeChange = useCallback(
    (mode) => {
      console.log('[SettingThemePage] handleModeChange → updateThemeConfig:', { mode });
      updateThemeConfig({ mode });
    },
    [updateThemeConfig]
  );

  const handleToggleAutoTime = useCallback(
    (value) => {
      console.log('[SettingThemePage] handleToggleAutoTime → updateThemeConfig:', { autoTimeSwitch: value });
      updateThemeConfig({ autoTimeSwitch: !!value });
    },
    [updateThemeConfig]
  );

  const handleSaveHours = useCallback(() => {
    const dh = parseInt(localDarkHour, 10);
    const lh = parseInt(localLightHour, 10);
    if (isNaN(dh) || dh < 0 || dh > 23 || isNaN(lh) || lh < 0 || lh > 23) {
      Alert.alert('时间错误', '请输入 0-23 之间的整数小时');
      return;
    }
    console.log('[SettingThemePage] handleSaveHours → updateThemeConfig:', { dh, lh });
    updateThemeConfig({ darkStartHour: dh, lightStartHour: lh });
    Alert.alert('保存成功', '自动切换小时已更新');
  }, [localDarkHour, localLightHour, updateThemeConfig]);

  const handleReset = useCallback(() => {
    Alert.alert('重置设置', '确定要恢复默认主题设置吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '确定',
        onPress: () => {
          console.log('[SettingThemePage] handleReset');
          resetThemeConfig();
        },
      },
    ]);
  }, [resetThemeConfig]);

  // ============================================================
  // 渲染
  // ============================================================
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* 标题栏 */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>主题设置</Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={[styles.closeText, { color: colors.primary }]}>关闭</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 主题预览 */}
        <ThemePreview theme={theme} effectiveTheme={effectiveTheme} />

        {/* 主题模式选项 */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            选择主题模式
          </Text>
          {MODE_OPTIONS.map((option) => (
            <RadioOption
              key={option.value}
              option={option}
              selected={themeConfig.mode === option.value}
              onSelect={handleModeChange}
              theme={theme}
            />
          ))}
        </View>

        {/* 自动切换区域 */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            自定义时间自动切换
          </Text>

          <View
            style={[
              styles.autoTimeCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.text }]}>
                启用自动切换
              </Text>
              <Switch
                value={themeConfig.autoTimeSwitch}
                onValueChange={handleToggleAutoTime}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={themeConfig.autoTimeSwitch ? colors.primary : colors.textTertiary}
              />
            </View>

            <Text style={[styles.hintText, { color: colors.textTertiary }]}>
              开启后，按自定义小时自动切换明暗，无需手动选择
            </Text>

            {themeConfig.autoTimeSwitch && (
              <>
                <View style={styles.hourInputsRow}>
                  <HourInput
                    label="深色开始 (小时)"
                    value={localDarkHour}
                    onChange={setLocalDarkHour}
                    theme={theme}
                  />
                  <HourInput
                    label="浅色开始 (小时)"
                    value={localLightHour}
                    onChange={setLocalLightHour}
                    theme={theme}
                  />
                </View>

                <TouchableOpacity
                  style={[styles.saveButton, { backgroundColor: colors.primary }]}
                  onPress={handleSaveHours}
                  activeOpacity={0.8}
                >
                  <Text style={styles.saveButtonText}>保存时间设置</Text>
                </TouchableOpacity>

                <Text style={[styles.hintText, { color: colors.textTertiary }]}>
                  深色：{themeConfig.darkStartHour}:00 - 次日 {themeConfig.lightStartHour}:00
                </Text>
              </>
            )}
          </View>
        </View>

        {/* 恢复默认按钮 */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.resetButton, { borderColor: colors.border }]}
            onPress={handleReset}
            activeOpacity={0.7}
          >
            <Text
              style={[styles.resetButtonText, { color: colors.textSecondary }]}
            >
              恢复默认
            </Text>
          </TouchableOpacity>
        </View>

        {/* 调试信息 */}
        <View style={[styles.debugInfo, { backgroundColor: colors.surface }]}>
          <Text style={[styles.debugText, { color: colors.textTertiary }]}>
            当前模式: {themeConfig.mode} | 自动切换:{' '}
            {themeConfig.autoTimeSwitch ? 'on' : 'off'}
          </Text>
          <Text style={[styles.debugText, { color: colors.textTertiary }]}>
            实际生效: {effectiveTheme} | 背景色: {colors.background}
          </Text>
          <Text style={[styles.debugText, { color: colors.textTertiary }]}>
            小时: darkStart={themeConfig.darkStartHour}, lightStart=
            {themeConfig.lightStartHour}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

// ============================================================
// 样式
// ============================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 8,
  },
  closeText: {
    fontSize: 16,
    fontWeight: '500',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },

  // 预览样式
  previewContainer: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  previewTitle: {
    fontSize: 12,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  previewCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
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
  previewMainText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  previewSubText: {
    fontSize: 14,
    marginBottom: 8,
  },
  previewDivider: {
    height: 1,
    width: '80%',
    marginVertical: 8,
  },
  previewTertiaryText: {
    fontSize: 12,
  },

  // 选项样式
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  optionIcon: {
    fontSize: 20,
    marginRight: 12,
  },
  optionLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  radioCircle: {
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

  // autoTime 样式
  autoTimeCard: {
    borderRadius: 12,
    padding: 16,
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
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  hourInputsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 12,
  },
  hourInputContainer: {
    flex: 1,
    marginHorizontal: 4,
  },
  hourLabel: {
    fontSize: 13,
    marginBottom: 6,
  },
  hourInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    textAlign: 'center',
  },
  saveButton: {
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },

  // 底部
  footer: {
    marginTop: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  resetButton: {
    height: 44,
    paddingHorizontal: 32,
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },

  // 调试
  debugInfo: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
  },
  debugText: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginBottom: 2,
  },
});

export default SettingThemePage;