import { EMOTION_KEY_MAP, type WeeklyStats } from '@/api/weeklyStatsApi';

export function defaultSummary(s: WeeklyStats): string {
  const rate = Math.round(s.habitCompletionRate);
  const emotion = s.dominantEmotion ? EMOTION_KEY_MAP[s.dominantEmotion].label : '平稳';
  if (rate >= 80) {
    return `这周表现非常棒！习惯完成率高达 ${rate}%，主导情绪为「${emotion}」，继续保持！`;
  }
  if (rate >= 50) {
    return `这周表现不错！完成了 ${rate}% 的习惯，主导情绪为「${emotion}」，继续加油！`;
  }
  return `本周习惯完成率为 ${rate}%，主导情绪为「${emotion}」，多陪伴孩子一起成长~`;
}

export function defaultSuggestions(s: WeeklyStats): string[] {
  const tips: string[] = [];
  if (s.habitCompletionRate < 70) {
    tips.push('习惯完成率偏低，可以试着把任务拆小一点、设置更具体的奖励');
  } else if (s.habitCompletionRate < 100) {
    tips.push('继续保持，争取下周 100% 完成');
  } else {
    tips.push('习惯坚持得很好！可以给孩子解锁一个新挑战了');
  }
  if (s.dominantEmotion && [3, 4].includes(s.dominantEmotion)) {
    tips.push('本周出现了较多负面情绪，建议多和孩子聊聊、安排户外活动');
  } else if (s.dominantEmotion === 5) {
    tips.push('本周出现了害怕情绪，关注孩子的具体焦虑来源');
  } else {
    tips.push('情绪整体平稳，多倾听孩子的心声');
  }
  if (s.pointsEarned < 30) {
    tips.push('本周积分较少，可以一起回顾下哪些习惯值得肯定');
  }
  return tips;
}
