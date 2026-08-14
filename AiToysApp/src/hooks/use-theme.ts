/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 *
 * 此 hook 已升级为完整的四态主题系统（light | dark | system | auto-time）
 * 包含 SecureStore 持久化和 auto-time 定时切换
 */

import { useTheme as useThemeContext } from '@/contexts/ThemeContext';

/**
 * 兼容旧 API 的 useTheme hook
 *
 * 注意：此 hook 需要在 ThemeProvider 内使用
 * 如需直接访问 ThemeContext，请从 '@/contexts/ThemeContext' 导入
 */
export function useTheme() {
  const context = useThemeContext();

  // 返回兼容旧 Colors API 的格式
  return context.theme.colors;
}

// 重新导出完整上下文供高级用法
export { useThemeContext as useFullTheme } from '@/contexts/ThemeContext';
export type { ThemeMode, RealTheme, Theme, ThemeColors, ThemeContextValue } from '@/contexts/ThemeContext';
