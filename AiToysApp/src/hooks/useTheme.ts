/**
 * useTheme - 主题 Hook
 *
 * 使用方式：
 * import { useTheme } from '@/hooks/useTheme';
 *
 * const { theme, isDark, mode, setMode } = useTheme();
 * // theme.colors.background, theme.colors.text 等
 */

import { useTheme as useThemeContext } from '@/contexts/themeContext';

// ============================================================
// 主 Hook：useTheme
// ============================================================

/**
 * 返回完整 ThemeContextValue。
 *
 * @example
 * ```tsx
 * import { useTheme } from '@/hooks/useTheme';
 *
 * function ProfilePage() {
 *   const { theme, isDark, mode, setMode, realTheme } = useTheme();
 *   return (
 *     <View style={{ backgroundColor: theme.colors.background }}>
 *       <Text style={{ color: theme.colors.text }}>
 *         {isDark ? '🌙 深色' : '☀️ 浅色'} · {mode}
 *       </Text>
 *       <Button title="切到深色" onPress={() => setMode('dark')} />
 *     </View>
 *   );
 * }
 * ```
 */
export function useTheme() {
  const context = useThemeContext();
  return context;
}

// ============================================================
// 透传导出
// ============================================================

export type {
  ThemeMode,
  RealTheme,
  Theme,
  ThemeColors,
  ThemeContextValue,
} from '@/contexts/themeContext';
