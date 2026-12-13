import { useMemo } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { getSemanticColors, type SemanticColors } from './semanticTokens';

/** 按当前主题取语义色，供 JSX 内联色使用 */
export function useSemanticColors(): SemanticColors {
  const { isDark } = useTheme();
  return useMemo(() => getSemanticColors(isDark), [isDark]);
}

/** 把 (c) => StyleSheet.create({...}) 包成随主题切换的样式 hook */
export function createThemedStyles<T>(factory: (c: SemanticColors) => T): () => T {
  return function useThemedStyles(): T {
    const { isDark } = useTheme();
    return useMemo(() => factory(getSemanticColors(isDark)), [isDark]);
  };
}
