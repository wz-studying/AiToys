
import { useTheme as useThemeContext } from '@/contexts/themeContext';


export function useTheme() {
  const context = useThemeContext();
  return context;
}


export type {
  ThemeMode,
  RealTheme,
  Theme,
  ThemeColors,
  ThemeContextValue,
} from '@/contexts/themeContext';
