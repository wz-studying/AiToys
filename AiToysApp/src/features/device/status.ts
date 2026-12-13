/**
 * 设备状态语义层：只产出档位与文案，颜色由调用方按主题映射。
 */

import type { SemanticColors } from '@/styles/semanticTokens';

export type DeviceTone = 'offline' | 'low' | 'medium' | 'high';

/** 电量档位（无离线概念），用于进度环 / 电量条 */
export type BatteryTone = Exclude<DeviceTone, 'offline'>;

/** 离线 > 低电(≤20) > 中电(≤50) > 高电 */
export function deviceToneOf(online: boolean, battery: number): DeviceTone {
  if (!online) return 'offline';
  if (battery <= 20) return 'low';
  if (battery <= 50) return 'medium';
  return 'high';
}

/** 设备档位文案，用于家庭卡片 */
export function deviceToneLabel(tone: DeviceTone): string {
  switch (tone) {
    case 'offline':
      return '休息中';
    case 'low':
      return '有点困了';
    case 'medium':
      return '精神不错';
    case 'high':
      return '精神饱满';
  }
}

/** 设备档位对应的语义色 */
export function deviceToneColor(c: SemanticColors, tone: DeviceTone): string {
  switch (tone) {
    case 'offline':
      return c.textTertiary;
    case 'low':
      return c.danger;
    case 'medium':
      return c.warning;
    case 'high':
      return c.success;
  }
}

/** 电量档位对应的语义色，用于进度环 */
export function batteryToneColor(c: SemanticColors, tone: BatteryTone): string {
  return deviceToneColor(c, tone);
}
