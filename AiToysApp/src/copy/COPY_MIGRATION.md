# 文案迁移指南

## 文件位置

- `src/copy/messages.ts` — 集中文案常量

## 三个分类

| 分类 | 导出名 | 用途 |
|---|---|---|
| 错误/提示消息 | `MSG.*` | API 错误、成功提示、空状态辅助 |
| 页面标题 | `PAGE_TITLE.*` | `Stack.Screen title`、`Header` |
| 按钮文案 | `BTN.*` | `<Button title={...}>` |

## 迁移步骤

### Step 1：替换硬编码字符串

**Before**
```tsx
<Text style={styles.error}>登录失败</Text>
<Button title="登录" onPress={handleLogin} />
```

**After**
```tsx
import { MSG, BTN } from '@/copy/messages';

<Text style={styles.error}>{MSG.LoginFailed}</Text>
<Button title={BTN.Login} onPress={handleLogin} />
```

### Step 2：替换页面标题

**Before**
```tsx
// app.json / screen options
title: '设备管理'
```

**After**
```tsx
import { PAGE_TITLE } from '@/copy/messages';

screenOptions={{ title: PAGE_TITLE.DeviceList }}
```

### Step 3：替换 API 错误 catch 分支

**Before**
```tsx
} catch (e) {
  Alert.alert('操作失败', '网络请求失败');
}
```

**After**
```tsx
} catch (e) {
  toast.error(MSG.NetworkError);
  // 或 Alert.alert(MSG.NetworkError)
}
```

## 已收录的文案映射

| 旧文案 | 新文案 key |
|---|---|
| 登录失败 | `MSG.LoginFailed` |
| 用户名或密码错误 | `MSG.WrongCredential` |
| 网络请求失败 | `MSG.NetworkError` |
| 数据加载失败 | `MSG.DataLoadFailed` |
| 设备不存在 | `MSG.DeviceNotFound` |
| 设备已被绑定 | `MSG.DeviceAlreadyBound` |
| 设备管理 | `PAGE_TITLE.DeviceList` |
| 绑定设备 | `PAGE_TITLE.DeviceBind` |
| 对话记录 | `PAGE_TITLE.ChatSessions` |
| 周报 | `PAGE_TITLE.WeeklyReport` |
| 儿童档案 | `PAGE_TITLE.ChildProfile` |
| 登录 | `BTN.Login` |
| 注册 | `BTN.Register` |
| 确认绑定 | `BTN.ConfirmBind` |
| 保存 | `BTN.Save` |
| 打卡 | `BTN.Checkin` |

## 保守策略

- ❌ 不自动替换任何业务文件
- ❌ 不删除任何旧硬编码文案
- 页面在重构时可顺便迁移
- 新写代码请从 `@/copy/messages` 取文案

## 动态文案

部分文案依赖变量（如孩子名），使用函数形式：

```tsx
MSG.BindSuccess(childName)
// → "🎉 太棒了！设备和「小明」成为好朋友了！"

MSG.CheckinSuccess(points)
// → "太棒了！今天又完成一项任务 ⭐+10分"

MSG.ChildSwitchSuccess(childName)
// → "切换到「小明」啦"
```
