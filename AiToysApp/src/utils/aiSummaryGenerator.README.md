# AI 周报总结

## 文件清单

| 文件 | 作用 |
|---|---|
| `src/utils/aiSummaryGenerator.ts` | 纯函数生成器（无依赖） |
| `src/components/common/AISummaryCard.tsx` | 卡片展示组件 |

## 设计要点

- **零依赖**：纯前端函数 + View 组件
- **可测试**：`generateAISummary` 是纯函数，输入相同 → 输出相同
- **可组合**：输出 `paragraphs[]`，业务页可完全替换
- **不破坏现有**：`reports/weekly.tsx` 当前有 `generateDefaultSummary`，新组件并行存在

## 用法

```tsx
import { generateAISummary } from '@/utils/aiSummaryGenerator';
import { AISummaryCard } from '@/components/common/AISummaryCard';

const summary = generateAISummary({
  stats,
  childName: currentChild?.childName,
});

return (
  <ScrollView>
    {/* 顶部：AI 周报总结 */}
    <AISummaryCard paragraphs={summary.paragraphs} />

    {/* 核心指标卡 */}
    <MetricsRow ... />
    ...
  </ScrollView>
);
```

## 规则优先级

```
1. 数据极少（records === 0）
   → "本周宝贝还没留下太多足迹哦..."

2. 习惯完成率 ≥ 80%
   → "非常棒！完成 N 天全部打卡"
   → 触发 tone = 'excellent'

3. 习惯完成率 50%-80%
   → "完成 N% 打卡，一起加油"
   → 触发 tone = 'good'

4. 习惯完成率 < 50%  且 有点数据
   → "打卡有点少，告诉你，帮你想办法"
   → 触发 tone = 'concern'

5. 习惯任务都没添加
   → "添加几个小习惯，让成长看得见"
   → 触发 tone = 'minimal'

6. 情绪子句
   - 有负面情绪 → "周三出现了一次难过... 多陪宝贝聊聊"
   - 主导开心   → "本周最常出现的是开心情绪..."
   - 其他主导   → "主导情绪是 XX，有起伏很正常"

7. 勋章子句
   - = 1         → "恭喜本周解锁了 1 个新勋章"
   - > 1         → "恭喜解锁了 N 个新勋章！宝贝的成长看得见"

8. 积分补充（前三段不足时）
   → "本周累计 N 分，每一份坚持都有回响"
```

## tone 含义

```ts
type Tone = 'excellent' | 'good' | 'concern' | 'minimal';
```

可用于：
- 切换主题色（excellent 用绿色，concern 用橙色）
- 切换标题图标
- 切换底部建议风格

## 输出结构

```ts
{
  paragraphs: ['本周XX非常棒！...', '本周XX解锁了1个勋章！...'],
  oneLine:    '本周XX非常棒... 本周XX解锁了1个勋章...',   // 用于分享
  tone:       'excellent' | 'good' | 'concern' | 'minimal',
}
```

## 不做的事

- ❌ 不修改 `reports/weekly.tsx`（保留原有 `summary`）
- ❌ 不修改任何 API 层
- ❌ 不依赖后端  `analysisSummary`

## 接入建议

如果用户希望接入：

```diff
// reports/weekly.tsx
+ import { generateAISummary } from '@/utils/aiSummaryGenerator';
+ import { AISummaryCard } from '@/components/common/AISummaryCard';

  ...
+ const aiSummary = useMemo(
+   () => generateAISummary({
+     stats,
+     childName: currentChild?.childName,
+   }),
+   [stats, currentChild?.childName],
+ );

  <ScrollView>
+   <AISummaryCard paragraphs={aiSummary.paragraphs} />
    {/* 周报头部 */}
    <View style={styles.heroCard}>
      ...
    </View>
    {/* 核心指标 */}
    ...
  </ScrollView>
```

业务页在重构时按上述 diff 接入即可。

## 测试样例

```ts
import { generateAISummary } from '@/utils/aiSummaryGenerator';

// 完成率高
const r1 = generateAISummary({
  stats: {
    habitCompletionRate: 90,
    achievementUnlocked: 2,
    dominantEmotion: 1,
    pointsEarned: 50,
    dailyStats: Array(7).fill({ date: '', habitDone: 3, habitTotal: 3 }),
    emotionDistribution: { 1: 5, 2: 1, 3: 0, 4: 0, 5: 0 },
  },
  childName: '小明',
});
// paragraphs[0] ≈ '本周小明表现非常棒！完成了 7 天的全部打卡，继续保持哦！'
// paragraphs[1] ≈ '本周最常出现的是开心情绪，看来小明度过了愉快的一周！'
// paragraphs[2] ≈ '恭喜解锁了 2 个新勋章！小明的成长看得见！🏆'

// 完成率中等 + 负面情绪
const r2 = generateAISummary({
  stats: {
    habitCompletionRate: 60,
    achievementUnlocked: 0,
    dominantEmotion: 2,
    dailyStats: [
      { date: '2026-07-22', habitDone: 0, habitTotal: 2, emotionType: 3 },  // 周三难过
      ...Array(6).fill({ date: '', habitDone: 1, habitTotal: 2 }),
    ],
    emotionDistribution: { 1: 2, 2: 4, 3: 1, 4: 0, 5: 0 },
    pointsEarned: 15,
  },
});
// 包含 "周三出现了一次难过的情绪"
```