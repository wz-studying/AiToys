/**
 * AI 周报总结生成器
 *
 * 功能：
 *  - 根据 WeeklyStats 数据动态生成 2-3 句自然语言总结
 *  - 不依赖后端，前端用纯函数生成
 *
 * 规则（按优先级 / 组合）：
 *  1. 习惯完成率 ≥ 80% → "非常棒"
 *  2. 习惯完成率 50-80% → "不错"
 *  3. 习惯完成率 < 50%  → "有点少"
 *  4. 主导情绪 = 开心 → "愉快的一周"
 *  5. 存在负面情绪（难过/生气/害怕）→ "建议关注 X 周X"
 *  6. 解锁勋章 ≥ 1 → "恭喜解锁 N 个新勋章"
 *  7. 数据极少 → "本周数据还没积累起来"
 *
 * 输出语义：
 *  - 段落
 *  - 段内允许子句（衔接词自然过渡）
 *  - 称呼孩子名字（childName）
 *
 * 用法：
 *   const { paragraphs } = generateAISummary({
 *     stats,
 *     childName: currentChild?.childName,
 *   });
 *
 *   <AISummaryCard paragraphs={paragraphs} />
 */

import {
  WeeklyStats,
  DayStats as DailyStats,
  EMOTION_KEY_MAP,
  EmotionKey,
} from '@/api/weeklyStatsApi';

const WEEKDAY_LABEL = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

interface GenerateParams {
  stats: WeeklyStats;
  childName?: string;
}

interface GenerateResult {
  paragraphs: string[];           // 多段
  oneLine: string;                // 单段拼接（用于分享）
  tone: 'excellent' | 'good' | 'concern' | 'minimal';
}

/* ── 工具：把孩子名安全的塞进句子 ──────────── */
function nickname(name?: string): string {
  if (!name) return '小宝贝';
  return name.length > 4 ? `${name}宝贝` : name;
}

/* ── 工具：统计满勤天数 ──────────────────────── */
function fullDoneDays(daily: DailyStats[] = []): number {
  return daily.filter(
    d => d.habitTotal > 0 && d.habitDone >= d.habitTotal,
  ).length;
}

/* ── 工具：找出最早出现的某类情绪日期 ───────── */
function firstNegativeDay(
  daily: DailyStats[] = [],
): { dayLabel: string; emotion: EmotionKey } | null {
  const negKeys: EmotionKey[] = [3, 4, 5]; // 难过/生气/害怕
  for (const d of daily) {
    if (d.emotionType && negKeys.includes(d.emotionType)) {
      const dt = new Date(d.date);
      const dayIndex = dt.getDay();
      const label = WEEKDAY_LABEL[(dayIndex + 6) % 7] || '某天';
      return { dayLabel: label, emotion: d.emotionType };
    }
  }
  return null;
}

/* ── 工具：统计本周有数据的总记录数 ─────────── */
function totalRecords(stats: WeeklyStats): number {
  const distTotal = Object.values(stats.emotionDistribution || {}).reduce(
    (s, v) => s + v,
    0,
  );
  const habitCount = (stats.dailyStats || []).filter(
    d => d.habitTotal > 0,
  ).length;
  return distTotal + habitCount + stats.pointsEarned;
}

/* ── 主生成函数 ─────────────────────────────── */
export function generateAISummary({
  stats,
  childName,
}: GenerateParams): GenerateResult {
  const nick = nickname(childName);
  const rate = stats.habitCompletionRate ?? 0;
  const fullDays = fullDoneDays(stats.dailyStats);
  const achievement = stats.achievementUnlocked ?? 0;
  const dominant = stats.dominantEmotion ?? null;
  const negDay = firstNegativeDay(stats.dailyStats);
  const records = totalRecords(stats);

  const paragraphs: string[] = [];
  let tone: GenerateResult['tone'] = 'good';

  // 场景 0：数据极少 → 友好提示
  if (records === 0) {
    return {
      paragraphs: [
        `本周${nick}还没留下太多足迹哦，多和AI玩具互动，下周就能看到专属周报啦~`,
      ],
      oneLine: `本周${nick}还没留下太多足迹哦，多和AI玩具互动，下周就能看到专属周报啦~`,
      tone: 'minimal',
    };
  }

  // ── 第一段：习惯表现 ──────────────────────
  if (rate >= 80) {
    tone = 'excellent';
    paragraphs.push(
      `本周${nick}表现非常棒！${
        fullDays > 0
          ? `完成了 ${fullDays} 天的全部打卡`
          : `习惯完成率高达 ${Math.round(rate)}%`
      }，继续保持哦！`,
    );
  } else if (rate >= 50) {
    tone = 'good';
    paragraphs.push(
      `本周${nick}完成了 ${Math.round(rate)}% 的打卡，还有提升空间，下周我们一起加油！`,
    );
  } else if ((stats.dailyStats || []).some(d => d.habitTotal > 0)) {
    tone = 'concern';
    paragraphs.push(
      `本周打卡有点少哦，是不是遇到什么困难了？告诉我，我帮你一起想办法！`,
    );
  } else {
    tone = 'minimal';
    paragraphs.push(
      `本周${nick}还没有打卡任务记录，可以去添加几个小习惯，让成长看得见~`,
    );
  }

  // ── 第二段：情绪状态 ──────────────────────
  if (negDay) {
    paragraphs.push(
      `${negDay.dayLabel}出现了一次${
        EMOTION_KEY_MAP[negDay.emotion].label
      }的情绪，建议关注一下当天发生了什么，多陪${nick}聊聊~`,
    );
  } else if (dominant === 1) {
    paragraphs.push(
      `本周最常出现的是开心情绪，看来${nick}度过了愉快的一周！`,
    );
  } else if (dominant && dominant !== 2) {
    paragraphs.push(
      `本周主导情绪是「${
        EMOTION_KEY_MAP[dominant].label
      }」，情绪有起伏很正常，多陪伴就好~`,
    );
  }

  // ── 第三段：勋章成就 ──────────────────────
  if (achievement >= 1) {
    paragraphs.push(
      achievement === 1
        ? `恭喜本周解锁了 1 个新勋章！太厉害了！🎉`
        : `恭喜解锁了 ${achievement} 个新勋章！${nick}的成长看得见！🏆`,
    );
  }

  // ── 第四段：积分感言 ──────────────────────
  if (stats.pointsEarned > 0 && paragraphs.length < 3) {
    paragraphs.push(
      `本周累计获得 ${stats.pointsEarned} 分，每一份坚持都有回响~`,
    );
  }

  const oneLine = paragraphs.join(' ');
  return { paragraphs, oneLine, tone };
}