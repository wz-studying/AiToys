# Loading 加载体系

## 已建立

| 文件 | 作用 |
|---|---|
| `src/components/common/Loading.tsx` | 已有，基础 Spinner（保留） |
| `src/components/common/PageLoading.tsx` | 全局遮罩式 Loading，10s 自动超时 |
| `src/components/common/Skeleton.tsx` | 骨架屏：基础/列表/卡片/段落 |
| `src/components/common/LoadingKit.ts` | 新组件聚合导出 |
| `src/hooks/useTimeout.ts` | `useTimeout` / `withTimeout` / `useLoadingTimeout` |

## 三种 Loading 形态

### 1. 页面级 Loading（遮罩）

```tsx
import { PageLoading } from '@/components/common/LoadingKit';

<PageLoading
  visible={switching}
  text="切换中..."
  onCancel={() => setSwitching(false)}
  onTimeout={() => Alert.alert('请求超时，请重试')}
/>
```

适用：切换儿童、切换周报日期、整页阻塞操作。
内置 10s 超时显示"请求超时"。

### 2. 组件级 Loading（骨架屏）

```tsx
import { Skeleton, SkeletonList, SkeletonCard } from '@/components/common/LoadingKit';

{loading ? <SkeletonCard rows={3} /> : <RealCard data={data} />}

{loading ? (
  <SkeletonList rows={5} rowHeight={60} />
) : (
  <FlatList data={list} ... />
)}
```

适用：首次加载的列表 / 卡片。

### 3. 按钮级 Loading

```tsx
import { Button } from '@/components/ui';

<Button
  title={loading ? '加载中...' : '登录'}
  loading={loading}
  disabled={loading}
  onPress={handleLogin}
/>
```

`<Button>` 组件已支持 `loading` prop（任务1时已实现），会自动禁用 + 显示 ActivityIndicator。

## 超时处理

### 简单超时检测

```tsx
import { useTimeout } from '@/hooks/useTimeout';

const [loading, setLoading] = useState(false);
const timedOut = useTimeout(loading, 10000);

if (timedOut) Alert.alert('请求超时，请重试');
```

### 带超时 Promise 包装

```tsx
import { withTimeout, TimeoutError } from '@/hooks/useTimeout';

try {
  const data = await withTimeout(api.getList(), 10000);
} catch (e) {
  if (e instanceof TimeoutError) {
    Alert.alert('请求超时，请重试');
  }
}
```

### 组合 hook

```tsx
import { useLoadingTimeout } from '@/hooks/useTimeout';

const { loading, error, timedOut, withError } = useLoadingTimeout(10000);

const run = async () => {
  try {
    await withError(api.login());
  } catch {
    // 错误已存到 error
  }
};
```

## 不做什么（保守）

- ❌ 不修改任何业务页面（按"保守"原则）
- ❌ 不改 `components/common/Loading.tsx` 老组件
- ❌ 不替换 `<ActivityIndicator>` 已有调用点
- ❌ 不加 request interceptor

## 推荐接入点（页面自行选择）

| 页面 | 建议 |
|---|---|
| 首页 (tabs/index) | 首次加载 → `SkeletonCard`；切换儿童 → `PageLoading` |
| 设备列表 (devices/index) | 首次加载 → `SkeletonList` |
| 对话列表 (chat/sessions) | 首次加载 → `SkeletonList` |
| 周报 (reports/weekly) | 切换日期 → `PageLoading` |
| 登录/注册 | 提交时 `<Button loading={...}>` |
| 打卡 / 绑定设备 | 提交按钮 `<Button loading={...}>` |
| 所有 async 函数 | `withTimeout(api.xxx(), 10000)` |

页面可在需要时直接导入使用，无需迁移。
