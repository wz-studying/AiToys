/**
 * 日期时间工具函数
 */

/** 格式化日期为 YYYY-MM-DD */
export function formatDate(date: Date | string, separator = '-'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}${separator}${month}${separator}${day}`;
}

/** 格式化时间为 HH:mm:ss */
export function formatTime(date: Date | string, includeSeconds = false): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  if (includeSeconds) {
    const seconds = String(d.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }
  return `${hours}:${minutes}`;
}

/** 格式化日期时间为 YYYY-MM-DD HH:mm */
export function formatDateTime(date: Date | string, includeSeconds = false): string {
  return `${formatDate(date)} ${formatTime(date, includeSeconds)}`;
}

/** 格式化相对时间（刚刚、几分钟前等） */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) {
    return '刚刚';
  }
  if (diffMinutes < 60) {
    return `${diffMinutes}分钟前`;
  }
  if (diffHours < 24) {
    return `${diffHours}小时前`;
  }
  if (diffDays < 7) {
    return `${diffDays}天前`;
  }
  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks}周前`;
  }
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months}月前`;
  }
  const years = Math.floor(diffDays / 365);
  return `${years}年前`;
}

/** 获取今天日期字符串 */
export function getToday(): string {
  return formatDate(new Date());
}

/** 获取指定日期是星期几 */
export function getWeekday(date: Date | string): number {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.getDay();
}

/** 获取星期几的中文名称 */
export function getWeekdayName(date: Date | string, short = false): string {
  const weekdays = short ? ['日', '一', '二', '三', '四', '五', '六'] : ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  return weekdays[getWeekday(date)];
}

/** 判断是否是今天 */
export function isToday(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const today = new Date();
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  );
}

/** 判断是否是昨天 */
export function isYesterday(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return (
    d.getDate() === yesterday.getDate() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getFullYear() === yesterday.getFullYear()
  );
}

/** 获取月份的天数 */
export function getMonthDays(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** 获取月份的第一天是星期几 */
export function getMonthFirstDay(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

/** 获取月份的最后一天 */
export function getMonthLastDay(year: number, month: number): Date {
  return new Date(year, month + 1, 0);
}

/** 判断日期是否在指定范围内 */
export function isDateInRange(date: Date | string, start: Date | string, end: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const s = typeof start === 'string' ? new Date(start) : start;
  const e = typeof end === 'string' ? new Date(end) : end;
  return d >= s && d <= e;
}

/** 计算两个日期之间的天数差 */
export function getDaysDiff(date1: Date | string, date2: Date | string): number {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
  const diffMs = Math.abs(d2.getTime() - d1.getTime());
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/** 获取日期的开始时间（00:00:00） */
export function getDateStart(date: Date | string): Date {
  const d = typeof date === 'string' ? new Date(date) : date;
  d.setHours(0, 0, 0, 0);
  return d;
}

/** 获取日期的结束时间（23:59:59） */
export function getDateEnd(date: Date | string): Date {
  const d = typeof date === 'string' ? new Date(date) : date;
  d.setHours(23, 59, 59, 999);
  return d;
}

/** 解析日期字符串为Date对象 */
export function parseDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
}
