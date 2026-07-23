# 打卡激励动画

## 文件

`src/components/common/CheckinCelebration.tsx`

## 动画时序

| 时间 | 事件 |
|---|---|
| 0ms | 中央 Emoji 放大出现（spring） |
| 100ms | 6 颗星星/彩纸向四周飞散 |
| 200ms | 右上角积分 ⭐+N 上飘 |
| 250ms | 激励语弹性入场 |
| 2000ms | 整体淡出 |
| 2280ms | 卸载 |

## 用法 A：hook 方式（推荐）

```tsx
import { useCheckinCelebration, CheckinCelebration } from '@/components/common/CheckinCelebration';
import { getRandomEncouragement } from '@/services/encouragementService';

const { show, props } = useCheckinCelebration();

const handleCheckin = async () => {
  try {
    await api.checkin(taskId);          // 1. 调接口
    const phrase = await getRandomEncouragement();  // 2. 取激励语
    show({ phrase, points: 10 });        // 3. 触发动画
    refreshTodayList();                  // 4. 刷新列表（同步或稍后）
  } catch (e) {
    toast.error('打卡失败');
  }
};

return (
  <>
    <Pressable onPress={handleCheckin}>
      <Text>我完成啦！</Text>
    </Pressable>

    <CheckinCelebration {...props} />
  </>
);
```

## 用法 B：受控方式

```tsx
const [show, setShow] = useState(false);
const [payload, setPayload] = useState({ phrase: '', points: 0 });

const trigger = async () => {
  const phrase = await getRandomEncouragement();
  setPayload({ phrase, points: 10 });
  setShow(true);
};

<CheckinCelebration
  visible={show}
  phrase={payload.phrase}
  points={payload.points}
  onDone={() => setShow(false)}
/>
```

## 与其他组件的协作

### 与 Toast 共存

- `ToastHost` 在根 layout
- `CheckinCelebration` 在打卡页内部
- Toast 在屏幕顶部居中（小条），Celebration 是全屏模态（Modal）
- 两者互不干扰，可同时出现（建议取消 Toast 的 checkin 类型，避免重复）

### 与鼓励语服务

```tsx
import { getRandomEncouragement } from '@/services/encouragementService';
const phrase = await getRandomEncouragement();
```

未来接入真实接口：`getRandomEncouragement()` 内部改为调 `/api/encouragement`。
当前为本地 15 条 mock 库。

## 自定义

| 参数 | 默认 | 说明 |
|---|---|---|
| `phrase` | — | 激励语文本 |
| `points` | — | 积分数字 |
| `onDone` | — | 动画结束回调 |

中央 Emoji 池：`⭐ 🌟 🎉 🎊 🏆`（随机）
彩纸池：`⭐ 🌟 ✨ 💫 🎉 🎊`（随机 6 个，环形分布 + 距离抖动）

## 接入点

推荐在以下页面集成：

| 页面 | 文件 |
|---|---|
| 习惯任务 | `src/pages/HabitTask/index.tsx` |
| 习惯日历 | `src/pages/HabitCalendar/index.tsx` |
| 任务详情 | `src/app/habits/[id].tsx` |

## 注意事项

- 使用 `react-native-reanimated` v4（项目已装）
- 必须 `<Modal>` 渲染，不能用 z-index，因为需要 statusBarTranslucent
- 默认背景半透明深色，点击空白处可关闭
- 列表刷新放在 `show()` 后即可，不必等动画结束（动画仅 2.3s）