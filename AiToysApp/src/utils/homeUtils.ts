/**
 * 首页共享工具函数
 *
 * 从 app/index.tsx 和 app/(tabs)/index.tsx 提取的公共逻辑
 */

/** 获取问候语 */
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

/** 格式化时间差（X分钟前） */
export function formatTimeSince(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 30) return '刚刚';
  if (diffSec < 60) return '30秒前';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 5) return `${diffMin}分钟前`;
  if (diffMin < 60) return `${diffMin}分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}小时前`;
  return `${Math.floor(diffHour / 24)}天前`;
}

/** 获取设备状态文案 */
export function getDeviceCopy(online: boolean, battery: number): string {
  if (!online) return '小智去休息了，等会儿再来吧 💤';
  if (battery <= 20) return '小智有点困了，该充电啦 🔋';
  return '小智正在陪小明，精神饱满 ✨';
}

/** 格式化今日日期 */
export function formatToday(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
  return `${y}年${m}月${day}日 ${w}`;
}

/** 格式化日期参数（API用） */
export function formatDateParam(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}
