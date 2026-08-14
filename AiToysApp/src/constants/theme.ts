/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
    tint: '#FF8A65',  // 暖橙主色调
    textTab: '#6B7280',
    card: '#FF8A65',  // 暖橙导航栏背景
    border: '#FFD0BC',
    // 暖橙品牌扩展色
    brand: '#FF8A65',
    brandLight: '#FFE5D0',
    brandDark: '#E66A45',
    // 背景扩展
    page: '#FAF8F5',
    cardBg: '#FFFFFF',
    // 文字扩展
    textPrimary: '#0F172A',
    textSecondary: '#6B7280',
    textTertiary: '#9AA3B2',
  },
  dark: {
    text: '#ffffff',
    background: '#121212',
    backgroundElement: '#1E1E1E',
    backgroundSelected: '#2A2A2A',
    textSecondary: '#B0B4BA',
    tint: '#FF8A65',  // 暖橙主色调（深色模式保持一致）
    textTab: '#9AA3B2',
    card: '#FF8A65',  // 暖橙导航栏背景
    border: '#3D3D3D',
    // 暖橙品牌扩展色（深色模式）
    brand: '#FF8A65',
    brandLight: '#3D2520',
    brandDark: '#FFB088',
    // 背景扩展（深色模式）
    page: '#0F0F0F',
    cardBg: '#1A1A1A',
    // 文字扩展（深色模式）
    textPrimary: '#F5F5F5',
    textSecondary: '#9CA3AF',
    textTertiary: '#6B7280',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
