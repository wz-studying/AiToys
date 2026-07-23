/**
 * Chat - 工具函数
 */

/** 把 ISO 时间戳格式化为"今天 / 昨天 / 更早"形式 */
export function formatSessionTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';

  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return `今天 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) {
    return `昨天 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // 同年内省略年份
  if (d.getFullYear() === now.getFullYear()) {
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
      d.getHours(),
    )}:${pad(d.getMinutes())}`;
  }

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

/** 把 ISO 时间戳格式化为"2026年7月22日 周三" */
export function formatLongDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const w = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${w}`;
}

/** 把 ISO 时间戳格式化为"HH:mm" */
export function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 把 ISO 格式化为 YYYY-MM-DD */
export function formatYmd(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 估算单条消息气泡渲染高度（用于 getItemLayout 性能优化） */
export function estimateBubbleHeight(
  content: string,
  hasAudio: boolean,
): number {
  // 基础：上 12 + 文本 + 下 12 = 24
  let h = 24;
  // 每 28 个字符一行，每行约 22（含行间距）
  const lines = Math.ceil((content?.length ?? 0) / 28);
  h += Math.max(1, lines) * 22;
  // 时间戳一行：22 + 间距 6
  h += 28;
  if (hasAudio) h += 44; // 音频条
  return h + 12; // 气泡外 marginBottom
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}
