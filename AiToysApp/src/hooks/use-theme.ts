/**
 * use-theme.ts - 主题 Hook 统一入口
 *
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 *
 * 【唯一职责】
 * 1. useTheme()         返回完整 ThemeContextValue（theme / isDark / mode / setMode / realTheme ...）
 * 2. useThemeColors()   仅返回 theme.colors，兼容遗留老代码
 *
 * 【为什么必须透传完整 contextValue】
 * 原实现 return context.theme.colors 只返回颜色对象，会导致：
 *   - 拿不到 setMode / isDark / mode 等字段（undefined）
 *   - const { setMode } = useTheme() 在运行期直接 crash
 *   - 解构出来的 colors 对象在某些 React 渲染优化路径下订阅断裂
 *
 * 修复后：useTheme() 返回完整 context，Provider 内 contextValue 引用每次
 * realTheme / mode / config / isReady 变化都会重新创建，useContext 触发
 * 所有消费者同步重渲染，App 内所有页面主题实时同步。
 *
 * 【统一导入约束】
 * 所有页面统一从 '@/hooks/use-theme' 引入，禁止直接 import '@/contexts/ThemeContext'。
 *
 * @author AiToys Team
 * @date 2026-08-17
 */

import { useTheme as useThemeContext } from '@/contexts/ThemeContext';

// ============================================================
// 主 Hook：useTheme
// ============================================================

/**
 * 返回完整 ThemeContextValue。
 *
 * @example 推荐新写法
 * ```tsx
 * import { useTheme } from '@/hooks/use-theme';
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
// 兼容 Hook：useThemeColors
// ============================================================

/**
 * 仅返回 theme.colors。供旧业务代码平滑过渡使用。
 *
 * @example 仅取颜色
 * ```tsx
 * import { useThemeColors } from '@/hooks/use-theme';
 *
 * function LegacyCard() {
 *   const colors = useThemeColors();
 *   return <View style={{ backgroundColor: colors.background }} />;
 * }
 * ```
 */
export function useThemeColors() {
  const { theme } = useThemeContext();
  return theme.colors;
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
} from '@/contexts/ThemeContext';

export { useThemeContext as useFullTheme } from '@/contexts/ThemeContext';
