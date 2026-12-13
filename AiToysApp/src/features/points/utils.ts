/**
 * Points - 工具函数
 */

import { POINTS_TYPE_META, type PointsType } from './api';
import { pointsType } from '@/styles/decorTokens';

/** 数字格式化（千分位） */
export function formatPoints(n: number): string {
  if (Number.isNaN(n) || n == null) return '0';
  return Math.round(n).toLocaleString('zh-CN');
}

/** 类型 → 显示 label */
export function typeLabel(type: PointsType): string {
  return POINTS_TYPE_META[type]?.label ?? '其他';
}

/** 类型 → emoji 图标 */
export function typeIcon(type: PointsType): string {
  return POINTS_TYPE_META[type]?.icon ?? '💰';
}

/** 类型 → 背景色 */
export function typeBg(type: PointsType): string {
  return POINTS_TYPE_META[type]?.iconBg ?? pointsType.adjust.bg;
}

/** 类型 → 文字色 */
export function typeTextColor(type: PointsType): string {
  return POINTS_TYPE_META[type]?.textColor ?? pointsType.adjust.text;
}

/** 时间戳 → "2026-07-22 19:30" */
export function formatRecordTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = new Date();
  if (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  ) {
    return `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  const ymd = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return `${ymd} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 时间戳 → "今天 19:30" */
export function formatTimeShort(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  const today = new Date();
  if (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  ) {
    return `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
