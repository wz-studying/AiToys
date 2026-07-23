# 空状态（Empty State）使用指南

## 已有组件

| 组件 | 文件 | 用途 |
|---|---|---|
| `EmptyState` | `components/common/EmptyState.tsx` | 原有基础版（保留不动） |
| `ScenarioEmpty` | `components/common/ScenarioEmpty.tsx` | 增强版：大圆背景 + token 配色 + 主按钮 |
| `EMPTY_SCENARIOS` | 同上 | 6 个预设场景文案 |

## 推荐写法

### 方式 A：直接传参（最灵活）

```tsx
import { ScenarioEmpty } from '@/components/common/ScenarioEmpty';

if (devices.length === 0) {
  return (
    <ScenarioEmpty
      icon="🧸"
      title="还没有绑定设备"
      description="扫描包装盒上的二维码，绑定你的AI玩具吧"
      actionText="立即绑定"
      onAction={() => router.push('/devices/bind')}
    />
  );
}
```

### 方式 B：用预设（最简洁）

```tsx
import { ScenarioEmpty, EMPTY_SCENARIOS } from '@/components/common/ScenarioEmpty';

if (sessions.length === 0) {
  const s = EMPTY_SCENARIOS.chat;
  return (
    <ScenarioEmpty
      {...s}
      onAction={() => router.push('/chat/new')}
    />
  );
}
```

## 6 个场景预设

| key | icon | iconBg | 标题 | 主按钮 |
|---|---|---|---|---|
| `device` | 🧸 | brand 橙 | 还没有绑定设备 | 立即绑定 |
| `chat` | 💬 | primary 蓝 | 还没有对话记录 | — |
| `emotion` | 📖 | brand 橙 | 还没有情绪记录 | 记录情绪 |
| `habit` | 📋 | success 青 | 本月还没有打卡记录 | 去添加任务 |
| `weeklyReport` | 📊 | primary 蓝 | 本周还没有数据 | — |
| `medals` | 🏅 | warning 黄 | 还没有解锁勋章 | 去打卡 |

## 插入点（建议接入的页面）

| 页面 | 文件 | 场景 |
|---|---|---|
| 设备列表 | `src/app/devices/index.tsx` | `device` |
| 对话记录 | `src/app/chat/sessions.tsx` | `chat` |
| 情绪日记 | `src/pages/EmotionDiary/index.tsx` | `emotion` |
| 习惯日历 | `src/pages/HabitCalendar/index.tsx` | `habit` |
| 周报 | `src/app/reports/weekly.tsx` | `weeklyReport` |
| 勋章墙 | `src/pages/Medals/index.tsx` | `medals` |

## 视觉规范

- **插画**：140×140 大圆背景 + 96×96 内圆，emoji 52px
- **背景色**：每个场景一个语义色（橙=设备/情绪，蓝=对话/周报，青=习惯，黄=勋章）
- **背景透明度**：外圆 20% / 内圆 35% 叠加形成"光晕"层次
- **标题**：18px Semibold
- **描述**：14px 副色，行高 22
- **主按钮**：最小宽度 160px，主色填充
- **副按钮**：文字链样式（可选）

## 不做什么（保守）

- ❌ 不修改任何业务页面（按"保守"原则）
- ❌ 不替换老 `EmptyState` 调用点
- ❌ 不改 `components/common/index.ts`

页面可在需要时直接 import 新组件使用。