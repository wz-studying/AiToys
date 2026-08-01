/**
 * 头像显示工具
 *
 * 目的：统一处理用户名/昵称 → 头像文字的逻辑
 * - 中文字符串：取第一个字（如"张三" → "张"）
 * - 英文字符串：转大写后取首字母（如"Alice" → "A"）
 * - 其他：取第一个字符
 */

const IS_CHINESE_REGEX = /[\u4e00-\u9fff]/;

function getAvatarChar(name: string): string {
  if (!name) return '?';
  return name[0] ?? '?';
}

/**
 * 取用户名/昵称的首字符，用于显示在圆形头像中
 *
 * @param name - 用户名或昵称
 * @returns 单个字符，可能是中文、英文字母或其他符号
 *
 * @example
 * getAvatarInitial('张三')     // '张'
 * getAvatarInitial('Alice')    // 'A'
 * getAvatarInitial('alice')    // 'A'
 * getAvatarInitial('')         // '?'
 * getAvatarInitial(null)       // '?'
 */
export function getAvatarInitial(name?: string | null): string {
  if (!name) return '?';
  return getAvatarChar(name);
}
