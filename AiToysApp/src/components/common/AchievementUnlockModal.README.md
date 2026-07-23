# 勋章解锁通知

## 文件清单

| 文件 | 作用 |
|---|---|
| `src/types/achievement.ts` | 勋章领域类型 + 分类主题 |
| `src/api/achievement.ts` | API 抽象层（含 mock） |
| `src/components/common/AchievementUnlockModal.tsx` | 解锁庆祝弹窗 |
| `src/components/common/MedalCard.tsx` | 勋章卡片（含 NEW 角标 + 呼吸光效） |
| `src/hooks/useAchievementWatcher.ts` | 首页自动检测 hook |

## 接入步骤

### Step 1：首页监听新勋章

`src/app/(tabs)/index.tsx`：

```tsx
import { useAchievementWatcher } from '@/hooks/useAchievementWatcher';
import { AchievementUnlockModal } from '@/components/common/AchievementUnlockModal';

export default function Home() {
  const { pendingAchievement, ackAchievement } = useAchievementWatcher();

  return (
    <>
      {/* 首页内容 */}
      <AchievementUnlockModal
        achievement={pendingAchievement}
        onClose={ackAchievement}
      />
    </>
  );
}
```

### Step 2：勋章墙渲染（含 NEW 角标）

`src/pages/Medals/index.tsx`：

```tsx
import { MedalCard } from '@/components/common/MedalCard';
import { achievementApi } from '@/api/achievement';

const [achievements, setAchievements] = useState<Achievement[]>([]);

useEffect(() => {
  achievementApi.listAll().then(r => {
    setAchievements(r.data.map(a => ({ ...a, isNew: !a.isViewed })));
  });
}, []);

// 关闭弹窗后刷新
<FlatList
  data={achievements}
  numColumns={3}
  renderItem={({ item }) => <MedalCard achievement={item} compact />}
  keyExtractor={i => String(i.id)}
/>
```

## 弹窗视觉

```
┌───────────────────────────┐
│  🎊 持续飘落彩纸（24 个）    │
│                            │
│      🎉 解锁新勋章！         │
│   ┌──────────────┐         │
│   │  ╭───────╮   │         │
│   │  │  🦷   │   │ ←  呼吸缩放    │
│   │  ╰───────╯   │         │
│   └──────────────┘         │
│       刷牙小卫士              │
│    🌱 习惯勋章（标签）       │
│  连续7天完成刷牙打卡...      │
│       [ 太棒了！ ]           │
└───────────────────────────┘
```

## 勋章墙 NEW 角标

```
┌──────┐       ┌──────┐
│ 🦷   │  NEW  │ 🏅   │
│刷牙小│ ←光晕→ │本周  │
│ 卫士 │       │勇士  │
└──────┘       └──────┘
 ↑ 已查看       ↑ 已查看（无 NEW）
```

- NEW 角标：呼吸缩放 0.95 ↔ 1.07（1.4s cycle）
- 卡片背景：呼吸光晕（4-6px 外发光）

## 后端接口约定

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/user-achievements?isViewed=false` | 未查看勋章 |
| GET | `/api/user-achievements` | 全部勋章 |
| POST | `/api/user-achievements/:id/view` | 标记已查看 |

`src/api/achievement.ts` 中已经预留好调用位置，
切换真实接口只需把 `shouldMock()` 改为 `false` 并接入实际 client。

## 分类主题

| 分类 | 主色 | 图标 | 场景 |
|---|---|---|---|
| habit | #FAAD14 | 🌱 | 习惯打卡 |
| chat | #1890FF | 💬 | 对话互动 |
| emotion | #EB2F96 | ❤️ | 情绪记录 |
| milestone | #722ED1 | 🏆 | 成长里程碑 |
| special | #F5222D | 🌟 | 特殊成就 |

## 验收对照

| 要求 | 状态 |
|---|---|
| 首页加载时查询 user_achievement is_viewed=false | ✅ `useAchievementWatcher` |
| 弹窗 + 彩纸飘落 | ✅ 24 个粒子持续飘落 |
| 中间大号勋章 + 🎉 | ✅ 160px 圆形 + 🎉 标题 |
| 标题"解锁新勋章！" | ✅ |
| 勋章名称 + 描述 | ✅ |
| "太棒了！" 按钮 + 调 markViewed API | ✅ `markViewed(userAchievementId)` |
| NEW 角标 / 呼吸光效 | ✅ `MedalCard` 含呼吸 + 光晕 |
| 仪式感 / 成就感 | ✅ Modal + 彩纸 + 弹缩 + 呼吸 |

## 保守策略

- ❌ 不修改任何业务页面（含首页 `(tabs)/index.tsx`）
- ❌ 不修改任何勋章墙页面
- ❌ API 用 mock 跑通，后端按约定接入即可
- 业务页面在重构时按"接入步骤"接入