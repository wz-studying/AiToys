# Toast 提示体系

## 已建立

| 文件 | 作用 |
|---|---|
| `src/store/useToastStore.ts` | Toast 全局状态 + `toast.success/error/warning/info/checkin` |
| `src/components/common/ToastHost.tsx` | 渲染层，顶部居中，4 种类型 |
| `src/services/encouragementService.ts` | 打卡激励语（接口 + 本地库 fallback） |
| `src/services/toastActions.ts` | 业务场景封装：登录/注册/绑定/打卡/切换 |
| `src/app/_layout.tsx` | 根 layout 已挂载 `<ToastHost />` |

## 三种用法

### 1. 极简：直接调 toast

```tsx
import { toast } from '@/store/useToastStore';
toast.success('操作成功');
toast.error('操作失败', '网络异常');
toast.warning('警告');
toast.info('正在同步');
```

默认 3s 自动消失，可点 × 关闭。

### 2. 业务封装：toastActions

```tsx
import { toastActions } from '@/services/toastActions';

toastActions.loginSuccess();
toastActions.loginFailed('密码错误');
toastActions.deviceBindSuccess('小天才 T1');
toastActions.profileSaveSuccess();
toastActions.switchChildSuccess('小明');

// 打卡完成：4s + ⭐+N
await toastActions.checkinCompleted(10);
```

### 3. 自定义时长 / 描述

```tsx
toast.success('保存成功', '档案已更新', 2000);
toast.error('上传失败', undefined, 5000);
```

## 打卡特殊 Toast

```tsx
toast.checkin('太棒了！今天又完成一项任务', 10);
```

- 显示时间：4s（默认 Toast 是 3s）
- 右侧带 ⭐+N 分徽章（橙色药丸）
- 激励语来源：`getRandomEncouragement()` → 接口优先，本地 15 句兜底

激励语库（本地）：
- 太棒了！今天又完成一项任务
- 坚持就是胜利，你真厉害！
- 今天的努力，明天的好习惯
- 又向前迈了一步，继续加油！
- 你的坚持让人佩服
- ...（共 15 句）

## 7 个场景建议接入（不动手，等你确认）

| 场景 | API | 文件 |
|---|---|---|
| 登录成功/失败 | `toastActions.loginSuccess()` | `Login.tsx` |
| 注册成功/失败 | `toastActions.registerSuccess()` | `Register.tsx` |
| 设备绑定成功/失败 | `toastActions.deviceBindSuccess()` | `devices/bind.tsx` |
| 设备解绑（先 confirm） | `toastActions.deviceUnbindSuccess()` | `devices/index.tsx` |
| 打卡完成 | `await toastActions.checkinCompleted(10)` | 打卡页 |
| 档案保存 | `toastActions.profileSaveSuccess()` | `children/profile.tsx` |
| 切换儿童 | `toastActions.switchChildSuccess()` | `ChildSelect.tsx` |

## 解绑前确认弹窗

```tsx
import { alert as dialog } from '@/store/useDialogStore';
import { toastActions } from '@/services/toastActions';

const handleUnbind = (device: Device) => {
  dialog.confirm(
    '确认解绑',
    `确定要解绑 ${device.name} 吗？`,
    async () => {
      try {
        await deviceApi.unbind(device.id);
        toastActions.deviceUnbindSuccess(device.name);
      } catch (e: any) {
        toastActions.deviceUnbindFailed(e?.message);
      }
    },
  );
};
```

## 不做什么（保守）

- ❌ 不改任何业务页面的 toast/alert 代码
- ❌ 不替换现有 `alert()` 调用
- ❌ 不动 `AlertModal` 组件
- ❌ 不加全局拦截

## 验收对照

| 要求 | 状态 |
|---|---|
| success/error/warning/info 4 类型 | ✅ |
| 顶部居中 + 3s 自动消失 | ✅ |
| 手动关闭 | ✅ |
| 打卡 4s + ⭐+N 分 | ✅ `toast.checkin` |
| 激励语随机 | ✅ `getRandomEncouragement` |
| 业务场景封装 | ✅ `toastActions` |
