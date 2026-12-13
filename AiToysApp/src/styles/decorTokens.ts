/**
 * 装饰色：固定语义色组，不随明暗主题切换。
 * 页面只从这里取装饰/图表/星图色，不写裸 hex。
 */

/** 深空页固定色板 */
export const space = {
  page: '#15182B',
  pageGradientFrom: '#181b38',
  pageGradientTo: '#242b4f',
  gradientOverlay: 'radial-gradient(ellipse at 25% 0%, rgba(129,140,248,0.30) 0%, rgba(99,102,241,0.18) 28%, rgba(36,43,79,1) 60%, #181b38 100%)',
  card: '#1E293B',
  cardAlt: '#1C2D3E',
  border: '#334155',
  divider: '#1E293B',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textTertiary: '#64748B',
  highlight: '#7DD3FC',
  glow: '#FBBF24',
  orange: '#FB923C',
} as const;

/** 图表序列，按顺序取用 */
export const chart = {
  series: [
    '#4DB6AC',
    '#FFB74D',
    '#5B7CFA',
    '#A78BFA',
    '#FF8A65',
    '#34C759',
  ],
  grid: '#E2E8F0',
  axis: '#94A3B8',
  positive: '#34D399',
  negative: '#F87171',
} as const;

/** 情绪标签固定色，七个标签各一色 */
export const mood = {
  happy: '#FFD93D',
  calm: '#74B9FF',
  sad: '#A29BFE',
  angry: '#FF7675',
  scared: '#B2BEC3',
  excited: '#FF9F43',
  tired: '#B0BEC5',
} as const;

/** 成就分类底色与强调色 */
export const category = {
  habit: { bg: '#E8F5E9', accent: '#4CAF50' },
  chat: { bg: '#E3F2FD', accent: '#1890FF' },
  emotion: { bg: '#FCE4EC', accent: '#EB2F96' },
  milestone: { bg: '#F3E5F5', accent: '#722ED1' },
  special: { bg: '#FFF1F0', accent: '#F5222D' },
} as const;

/** 积分流水类型标识色 */
export const pointsType = {
  earn: { bg: '#E8F5E9', text: '#2E8B57' },
  bonus: { bg: '#FFF8E1', text: '#C2901A' },
  redeem: { bg: '#FFEBEE', text: '#C62828' },
  adjust: { bg: '#E3F2FD', text: '#1565C0' },
} as const;

/** 习惯星图节点色，按索引循环 */
export const starNode = [
  '#FF8A65',
  '#FFC838',
  '#4DB6AC',
  '#7DD3FC',
  '#A78BFA',
  '#FBBF24',
] as const;

/** 今日星球节点色，按索引循环 */
export const taskStar = [
  '#FF8A65',
  '#4FC3F7',
  '#AED581',
  '#FFD54F',
  '#F06292',
  '#BA68C8',
  '#4DB6AC',
  '#FFB74D',
] as const;

/** 姿态告警等级色 */
export const postureLevel = {
  none: '#00B894',
  mild: '#FDCB6E',
  moderate: '#E17055',
  severe: '#D63031',
} as const;

/** 通知紧急度色 */
export const noticeLevel = {
  info: '#0984E3',
  warning: '#FDCB6E',
  urgent: '#D63031',
} as const;

/** 彩屑（庆祝动效） */
export const confetti = [
  '#FF85A2',
  '#FF8A65',
  '#FFB74D',
  '#4DB6AC',
  '#7E57C2',
  '#42A5F5',
] as const;

/** 打卡状态色 */
export const checkinStatus = {
  completed: '#4DB6AC',
  partial: '#FFB74D',
  missed: '#EF5350',
  future: '#E0E0E0',
} as const;

/** 习惯卡片强调色，按名称关键词取用 */
export const habitAccent = {
  default: '#6C5CE7',
  sleep: '#6C5CE7',
  brush: '#00B894',
  study: '#0984E3',
  sport: '#FDCB6E',
  eyeCare: '#E17055',
} as const;

/** 习惯模板分类浅底 */
export const habitTemplate = {
  life: '#FFF7F0',
  study: '#F0F7FF',
  health: '#F0FFF7',
  eyeCare: '#F5F0FF',
  custom: '#FFF0F5',
} as const;

/** 习惯轨道星图配色：深空主题固定色 */
export const orbit = {
  planetIdle: '#7c84f0',
  planetIdleGlow: '#989cff',
  planetDone: '#ffc838',
  glowDone: '#ffd362',
  glowIdle: '#8b7dff',
  pulseInner: '#FFD700',
  pulseOuter: '#FFE680',
  plusOne: '#FFD700',
  centerGlow: '#818CF8',
  centerHaloInner: 'rgba(129,140,248,0.45)',
  centerHaloOuter: 'rgba(99,102,241,0.18)',
  centerHaloRing: 'rgba(99,102,241,0.18)',
  centerHaloShadow:
    '0 0 24px 6px rgba(129,140,248,0.45), 0 0 56px 12px rgba(99,102,241,0.30)',
  centerAvatarBorder: 'rgba(165,180,252,0.4)',
  avatarGradientFrom: '#BAE6FD',
  avatarGradientTo: '#C4B5FD',
  labelIdle: '#f3f5fd',
  labelDone: '#FFD54F',
  checkBadge: '#22C55E',
  ringTrack: 'rgba(90,110,170,0.10)',
  planetSheen:
    'radial-gradient(circle at 50% 36%, rgba(100,120,190,0.12), transparent 78%)',
  textShadow: 'rgba(0,0,0,0.35)',
} as const;

/** 情绪趋势图固定配饰色 */
export const emotionTrend = {
  emptyPoint: '#94A3B8',
  line: '#94A3B8',
  canvas: '#FAFBFC',
  alertBg: '#FEF3C7',
  alertText: '#92400E',
} as const;

/** 阴影墨色 */
export const shadowInk = '#000000';

/** 未成年人模式强调粉 */
export const minorModeAccent = '#FF6B9D';

/** Token 充值强调橙 */
export const rechargeAccent = '#FF6B35';

/** 微信授权绿 */
export const wechatGreen = '#07C160';

/** 通知 LED 粉 */
export const notificationLight = '#FF85A2';

/** 页面顶部强调粉 */
export const headerAccent = '#FF85A2';

/** 金色（积分飞升、皇冠） */
export const gold = {
  deep: '#B8860B',
  text: '#7B3F00',
  bright: '#FFD700',
  warm: '#FFA500',
} as const;

/** 收藏语录暖色调 */
export const quoteWarm = {
  page: '#FFF8F0',
  deepText: '#9A3412',
  accent: '#EA580C',
  chip: '#FFE0CC',
} as const;

/** 蓝色（渐变按钮） */
export const gradientBlue = {
  from: '#3C9FFE',
  to: '#0274DF',
  flat: '#208AEF',
} as const;

export const decorTokens = {
  space,
  chart,
  mood,
  category,
  pointsType,
  starNode,
  taskStar,
  postureLevel,
  noticeLevel,
  checkinStatus,
  habitAccent,
  habitTemplate,
  orbit,
  emotionTrend,
  minorModeAccent,
  rechargeAccent,
  wechatGreen,
  notificationLight,
  headerAccent,
  gold,
  gradientBlue,
} as const;

export default decorTokens;
