/**
 * 打卡激励语库
 *
 * 由于 "从 encouragement_phrase 表随机取一条" 需要后端支持，
 * 纯前端场景下提供本地 mock 库（15 条预置激励语）。
 * 后端联调后可在 getRandomEncouragement 里替换为真实 fetch。
 */

const PHRASES: string[] = [
  '太棒了！今天又完成一项任务',
  '坚持就是胜利，你真厉害！',
  '今天的努力，明天的好习惯',
  '又向前迈了一步，继续加油！',
  '你的坚持让人佩服',
  '棒棒的！明天也要这么棒哦',
  '成功属于坚持不懈的你',
  '又打卡成功啦，给自己鼓个掌',
  '一步一步，你比想象中更优秀',
  '今天的你比昨天更出色',
  '小小的习惯，大大的改变',
  '汗水换来成长，继续保持',
  '坚持打卡，就是最好的自己',
  '今天又完成一项，超棒！',
  '每一个小进步都值得庆祝',
];

/**
 * 随机取一条激励语。
 * 当前版本同步返回本地激励语（mock 后端）。
 * 真实接口接入：return fetch('/api/encouragement').then(...).catch(() => getLocal())
 */
export async function getRandomEncouragement(): Promise<string> {
  return getLocalEncouragement();
}

/** 同步本地取一条 */
export function getLocalEncouragement(): string {
  return PHRASES[Math.floor(Math.random() * PHRASES.length)];
}

/** 全部激励语（用于预览） */
export const ALL_PHRASES = PHRASES;