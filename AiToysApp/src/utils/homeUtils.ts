export function getGreeting(now: Date): string {
  const h = now.getHours();
  if (h >= 5 && h < 12) return '☀️ 早安，新的一天开始啦！';
  if (h >= 12 && h < 18) return '🌤️ 下午好，今天过得开心吗？';
  if (h >= 18 && h < 22) return '🌙 晚上好，睡前故事时间快到啦！';
  return '🌙 夜深了，小智和小明都休息了吗？';
}

/** 计算宝宝出生天数 */
export function getLifeDays(birthday: string | null, now: Date): number | null {
  if (!birthday) return null;
  const birth = new Date(birthday);
  if (isNaN(birth.getTime())) return null;
  const ms = now.getTime() - birth.getTime();
  if (ms < 0) return 0;
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}
