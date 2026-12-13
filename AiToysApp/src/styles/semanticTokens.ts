/**
 * 语义色板：明暗两套同键位，页面只取语义键。
 */

export interface SemanticColors {
  /** 页面底色 */
  page: string;
  /** 卡片底色 */
  card: string;
  /** 次级卡片 / 内嵌容器 */
  cardAlt: string;
  /** 输入框底色 */
  inputBg: string;
  /** 正文 */
  textPrimary: string;
  /** 次要文字 */
  textSecondary: string;
  /** 弱化文字 */
  textTertiary: string;
  /** 反色文字（品牌底上） */
  textInverse: string;
  /** 分割线 */
  divider: string;
  /** 边框 */
  border: string;
  /** 强边框（描边卡片、可点击块） */
  borderStrong: string;
  /** 品牌主色 */
  brand: string;
  /** 顶部栏底色：亮色用品牌色，暗色用卡片色 */
  headerBg: string;
  /** 品牌浅底 */
  brandTint: string;
  /** 品牌浅底上的文字 */
  brandText: string;
  /** 标签底色 */
  chipBg: string;
  /** 分段控件底色 */
  segmentBg: string;
  /** 危险色 */
  danger: string;
  /** 危险浅底 */
  dangerTint: string;
  /** 危险浅底上的文字 */
  dangerText: string;
  /** 成功色 */
  success: string;
  /** 成功浅底 */
  successTint: string;
  /** 成功浅底上的文字 */
  successText: string;
  /** 警告色 */
  warning: string;
  /** 警告浅底 */
  warningTint: string;
  /** 警告浅底上的文字 */
  warningText: string;
  /** 信息色（链接 / 操作蓝） */
  info: string;
  /** 信息浅底 */
  infoTint: string;
  /** 信息浅底上的文字 */
  infoText: string;
  /** 辅助色：紫罗兰（情绪、陪伴） */
  accent: string;
  /** 紫罗兰浅底 */
  accentTint: string;
  /** 品牌底色上的次级文字 */
  textOnBrandMuted: string;
  /** 品牌底上的半透明块 */
  brandGlass: string;
  /** 品牌底上的半透明分割 */
  brandGlassStrong: string;
  /** 弹窗遮罩 */
  overlay: string;
  /** 暖色浅底（情绪、完成态提示条） */
  warmSoft: string;
  /** 暖色强调底（已完成卡片） */
  warmSurface: string;
  /** 暖色描边 */
  warmBorder: string;
  /** 内容分类浅底，按语义分组给色 */
  tints: TintColors;
}

/** 分类浅底：只做背景，配 textPrimary 或对应状态文字色 */
export interface TintColors {
  green: string;
  orange: string;
  amber: string;
  blue: string;
  sky: string;
  pink: string;
  rose: string;
  peach: string;
  ice: string;
  violet: string;
}

const LIGHT: SemanticColors = {
  page: '#FAF8F5',
  card: '#FFFFFF',
  cardAlt: '#F5F5F5',
  inputBg: '#F5F5F5',
  textPrimary: '#0F172A',
  textSecondary: '#6B7280',
  textTertiary: '#9AA3B2',
  textInverse: '#FFFFFF',
  divider: '#F3F4F6',
  border: '#E5E7EB',
  borderStrong: '#D1D5DB',
  brand: '#FF8A65',
  headerBg: '#FF8A65',
  brandTint: '#FFE5D0',
  brandText: '#E65100',
  chipBg: '#FFF3E0',
  segmentBg: '#F3F4F6',
  danger: '#EF5350',
  dangerTint: '#FFE5E5',
  dangerText: '#C62828',
  success: '#4DB6AC',
  successTint: '#DFF7F5',
  successText: '#1B5E20',
  warning: '#FFB74D',
  warningTint: '#FFF1E0',
  warningText: '#8B5A00',
  info: '#007AFF',
  infoTint: '#EEF2FF',
  infoText: '#1565C0',
  accent: '#A78BFA',
  accentTint: '#EDE9FE',
  textOnBrandMuted: 'rgba(255,255,255,0.75)',
  brandGlass: 'rgba(255,255,255,0.18)',
  brandGlassStrong: 'rgba(255,255,255,0.30)',
  overlay: 'rgba(0,0,0,0.5)',
  warmSoft: '#FFF7E8',
  warmSurface: '#FFFBF0',
  warmBorder: '#FFE0A0',
  tints: {
    green: '#E8F5E9',
    orange: '#FFF7E6',
    amber: '#FFF3E0',
    blue: '#E8F2FF',
    sky: '#E3F2FD',
    pink: '#FFEEF6',
    rose: '#FFF5F5',
    peach: '#FFF1E8',
    ice: '#F0F8FF',
    violet: '#F5F0FF',
  },
};

const DARK: SemanticColors = {
  page: '#0F0F0F',
  card: '#1A1A1A',
  cardAlt: '#1E1E1E',
  inputBg: '#121212',
  textPrimary: '#F5F5F5',
  textSecondary: '#9CA3AF',
  textTertiary: '#6B7280',
  textInverse: '#FFFFFF',
  divider: '#3D3D3D',
  border: '#333333',
  borderStrong: '#4A4A4A',
  brand: '#FF8A65',
  headerBg: '#1A1A1A',
  brandTint: '#2A1A10',
  brandText: '#FFB088',
  chipBg: '#3D2520',
  segmentBg: '#2A2A2A',
  danger: '#EF5350',
  dangerTint: '#3A1618',
  dangerText: '#FF8A85',
  success: '#4ADE80',
  successTint: '#14321F',
  successText: '#7BE3A1',
  warning: '#FBBF24',
  warningTint: '#3A2A0E',
  warningText: '#FFD166',
  info: '#5B9BFF',
  infoTint: '#16233A',
  infoText: '#8FC0FF',
  accent: '#A78BFA',
  accentTint: '#241C3A',
  textOnBrandMuted: 'rgba(255,255,255,0.75)',
  brandGlass: 'rgba(255,255,255,0.18)',
  brandGlassStrong: 'rgba(255,255,255,0.30)',
  overlay: 'rgba(0,0,0,0.7)',
  warmSoft: '#2A2214',
  warmSurface: '#2B2413',
  warmBorder: '#4A3A18',
  tints: {
    green: '#16281A',
    orange: '#2A1F12',
    amber: '#2B2110',
    blue: '#141E2E',
    sky: '#122231',
    pink: '#2A1820',
    rose: '#2A1717',
    peach: '#2A1D14',
    ice: '#141F26',
    violet: '#211C31',
  },
};

/** 按主题取语义色；页面用 makeXxxStyles(c) 一次性生成样式 */
export function getSemanticColors(isDark: boolean): SemanticColors {
  return isDark ? DARK : LIGHT;
}

export const semanticColors = { light: LIGHT, dark: DARK } as const;
