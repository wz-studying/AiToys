/**
 * ThemeContext 类型定义
 * 与 ThemeContext.js 重构后的新 API 对应
 */

export interface ThemeConfig {
  mode: 'system' | 'light' | 'dark';
  autoTimeSwitch: boolean;
  darkStartHour: number;
  lightStartHour: number;
}

export interface ThemeContextValue {
  theme: any;
  effectiveTheme: 'light' | 'dark';
  themeConfig: ThemeConfig;
  updateThemeConfig: (patch: Partial<ThemeConfig>) => void;
  setThemeConfig: (updater: ThemeConfig | ((prev: ThemeConfig) => ThemeConfig)) => void;
  setMode: (mode: string) => void;
  setAutoTimeSwitch: (enabled: boolean) => void;
  setDarkStartHour: (hour: number) => void;
  setLightStartHour: (hour: number) => void;
  setAutoTimeHours: (darkStartHour: number, lightStartHour: number) => void;
  resetThemeConfig: () => void;
  getEffectiveTheme: () => 'light' | 'dark';
}
