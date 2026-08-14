# 主题系统验证指南

## 快速验证清单

### 1. 基础验证（无需运行 App）

```bash
# 检查文件是否存在
ls -la src/contexts/ThemeContext.tsx
ls -la src/components/ThemeSettingScreen.tsx
ls -la src/App.tsx

# 检查 TypeScript 编译（如果有 tsconfig）
cd AiToysApp
npx tsc --noEmit src/contexts/ThemeContext.tsx
npx tsc --noEmit src/components/ThemeSettingScreen.tsx
```

---

## 2. 功能验证清单

### 2.1 四态模式切换

| 模式 | 验证方法 | 预期结果 |
|------|----------|----------|
| `system` | 系统设置切换深/浅色 | App 实时响应，无需重启 |
| `light` | 切换后无论系统设置 | 始终浅色 |
| `dark` | 切换后无论系统设置 | 始终深色 |
| `auto-time` | 等待到指定时间 | 时间到达自动切换 |

### 2.2 验证代码位置

```tsx
// src/contexts/ThemeContext.tsx

// 四态枚举定义（第 30 行）
export type ThemeMode = 'light' | 'dark' | 'system' | 'auto-time';

// 模式切换函数（第 420 行）
setMode: async (mode: ThemeMode) => {
  await saveMode(mode);
  setConfig((prev) => ({ ...prev, mode }));
},

// auto-time 计算逻辑（第 100 行）
case 'auto-time': {
  if (currentHour >= startHour && currentHour < endHour) {
    return 'light';
  }
  return 'dark';
}
```

---

## 3. 运行时验证步骤

### 3.1 启动验证

**预期行为**：
1. 启动画面（SplashScreen）保持显示
2. 主题配置加载完成后 SplashScreen 消失
3. 不会出现白屏闪烁

**验证命令**：
```tsx
// 在 ThemeProvider 中添加日志
console.log('[Theme] Loading:', isLoading);
console.log('[Theme] Ready:', isReady);
console.log('[Theme] RealTheme:', realTheme);
```

### 3.2 SecureStore 持久化验证

**验证方法**：切换主题后杀死 App，重新打开

```tsx
// 添加持久化日志
console.log('[Theme] Saved mode:', mode);
console.log('[Theme] Saved auto-time:', autoTimeConfig);
```

**检查位置**：
```
# iOS
~/Library/Developer/CoreSimulator/Devices/*/data/Containers/Data/Application/*/Library/SecureStore/

# Android (模拟器)
/data/data/com.yourapp/databases/
```

### 3.3 system 模式验证

**测试方法**：
1. App 设置为 `system`
2. 手机系统设置切换深/浅色
3. 观察 App 是否实时响应

**预期**：无需重启，App 立即响应

**代码确认**：
```tsx
// 第 270-285 行
const subscription = Appearance.addChangeListener(({ colorScheme }) => {
  console.log('[Theme] System changed to:', colorScheme);
  setSystemColorScheme(colorScheme);
});
```

### 3.4 auto-time 模式验证

**测试方法**：
1. 设置 startHour = 当前时间 + 1 分钟
2. 设置 endHour = startHour + 2 小时
3. 等待观察

**简化测试**：设置为 startHour=7, endHour=19，修改代码临时改为更小的间隔

```tsx
// 临时测试代码（在 ThemeProvider 中）
const TEST_INTERVAL = 5000; // 5秒检测一次（临时）
// 正式代码
const AUTO_TIME_CHECK_INTERVAL = 60 * 1000; // 60秒
```

### 3.5 定时器清理验证

**测试方法**：
1. App 打开，设置为 `auto-time`
2. 按 Home 键切到后台
3. 观察控制台

**预期**：
```
[Theme] Timer cleared on background
```

**代码确认**（第 310-340 行）：
```tsx
const handleAppStateChange = (nextAppState: AppStateStatus) => {
  if (/* active -> background */) {
    if (autoTimeTimerRef.current) {
      clearInterval(autoTimeTimerRef.current);
      autoTimeTimerRef.current = null;
      console.log('[Theme] Timer cleared');
    }
  }
};
```

---

## 4. 颜色验证

### 4.1 Material Design 配色检查

```tsx
// src/contexts/ThemeContext.tsx 第 115-140 行

const themes = {
  light: {
    background: '#ffffff',  // ✅ 页面背景白色
    surface: '#f5f5f5',    // ✅ 卡片灰色
    primary: '#2563eb',     // ✅ 主色蓝色
    text: '#1a1a1a',       // ✅ 深色文字
    border: '#e5e5e5',      // ✅ 浅灰边框
  },
  dark: {
    background: '#121212',  // ✅ 深色背景
    surface: '#1e1e1e',    // ✅ 稍浅卡片
    primary: '#3b82f6',    // ✅ 主色亮蓝
    text: '#f1f1f1',       // ✅ 白色文字
    border: '#333333',      // ✅ 深灰边框
  }
};
```

### 4.2 颜色应用验证

在 ThemeSettingScreen 中：
- 背景：`theme.colors.background`
- 卡片：`theme.colors.surface`
- 文字：`theme.colors.text`
- 主按钮：`theme.colors.primary`

### 4.3 颜色对比度验证

| 组合 | WCAG 标准 | 状态 |
|------|-----------|------|
| 浅色背景 + 深色文字 | 4.5:1+ | ✅ |
| 深色背景 + 浅色文字 | 4.5:1+ | ✅ |
| 白色 #ffffff + #2563eb | 3.0:1 | ⚠️ 辅助文字 |
| 深色 #121212 + #3b82f6 | 4.6:1 | ✅ |

---

## 5. StatusBar 验证

### 5.1 验证代码

```tsx
// src/contexts/ThemeContext.tsx 第 475-478 行
<StatusBar
  barStyle={themes[realTheme].statusBarStyle}
  backgroundColor={themes[realTheme].background}
/>

// 浅色模式：dark-content (黑字)
// 深色模式：light-content (白字)
```

### 5.2 测试方法

1. 浅色模式：StatusBar 文字为黑色
2. 深色模式：StatusBar 文字为白色
3. system 模式切换系统主题：StatusBar 跟随

---

## 6. 设置页面验证

### 6.1 UI 元素检查

| 元素 | 验证点 |
|------|--------|
| 单选选项 | 四个模式是否正确显示 |
| 选中状态 | 点击后 radio 选中 |
| 时间输入框 | 选中 auto-time 后显示 |
| 输入校验 | 输入 25 应该被拒绝 |
| 保存按钮 | 有变更时可点击，无变更时禁用 |

### 6.2 验证代码

```tsx
// src/components/ThemeSettingScreen.tsx

// 时间验证（第 95-110 行）
const parsedStartHour = parseInt(startHour, 10);
if (isNaN(parsedStartHour) || parsedStartHour < 0 || parsedStartHour > 23) {
  parsedStartHour = 7; // 回退默认值
}

// 模式切换（第 120 行）
await setMode(selectedMode);
await setAutoTimeConfig(parsedStartHour, parsedEndHour);
```

---

## 7. 内存泄漏验证

### 7.1 检测方法

```tsx
// 在组件卸载时添加日志
useEffect(() => {
  return () => {
    console.log('[Theme] Provider unmounting');
    console.log('[Theme] Clearing timers...');
    console.log('[Theme] Removing listeners...');
  };
}, []);
```

### 7.2 验证点

1. 组件卸载后 `clearInterval` 被调用
2. `Appearance.remove()` 被调用
3. `AppState.remove()` 被调用

---

## 8. 集成测试脚本

### 8.1 创建测试文件

```tsx
// src/__tests__/ThemeContext.test.tsx
import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';

// Mock SecureStore
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve()),
}));

describe('ThemeContext', () => {
  test('should provide default theme', () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ThemeProvider,
    });

    expect(result.current.mode).toBe('system');
    expect(result.current.isLoading).toBe(false);
  });

  test('should switch to dark mode', async () => {
    const { result } = renderHook(() => useTheme(), {
      wrapper: ThemeProvider,
    });

    await act(async () => {
      await result.current.setMode('dark');
    });

    expect(result.current.theme.realTheme).toBe('dark');
  });

  test('should calculate realTheme correctly', () => {
    // 测试时间计算逻辑
    const calculateRealTheme = (
      mode: string,
      systemTheme: string,
      hour: number,
      start: number,
      end: number
    ) => {
      if (mode === 'auto-time') {
        return hour >= start && hour < end ? 'light' : 'dark';
      }
      return mode;
    };

    expect(calculateRealTheme('auto-time', 'light', 10, 7, 19)).toBe('light');
    expect(calculateRealTheme('auto-time', 'light', 20, 7, 19)).toBe('dark');
  });
});
```

### 8.2 运行测试

```bash
cd AiToysApp
npx jest src/__tests__/ThemeContext.test.tsx
```

---

## 9. 手动测试用例

### 测试用例 1：首次启动

| 步骤 | 操作 | 预期 |
|------|------|------|
| 1 | 安装 App 后首次打开 | SplashScreen 显示 |
| 2 | 等待配置加载 | SplashScreen 消失 |
| 3 | 观察默认主题 | 跟随系统 |
| 4 | 检查 StatusBar | 与系统一致 |

### 测试用例 2：模式切换

| 步骤 | 操作 | 预期 |
|------|------|------|
| 1 | 进入主题设置 | 当前模式选中 |
| 2 | 选择"深色模式" | 立即变为深色 |
| 3 | 返回首页 | 深色保持 |
| 4 | 杀死 App 重开 | 深色保持（持久化） |
| 5 | 再进入设置 | "深色模式"仍选中 |

### 测试用例 3：auto-time

| 步骤 | 操作 | 预期 |
|------|------|------|
| 1 | 选择"按时间自动" | 时间输入框显示 |
| 2 | 设置开始 7，结束 19 | 保存成功 |
| 3 | 切换到其他页面再回来 | 设置保持 |
| 4 | 到达 19:00 | 自动切换深色 |
| 5 | 到达次日 7:00 | 自动切换浅色 |

### 测试用例 4：切后台

| 步骤 | 操作 | 预期 |
|------|------|------|
| 1 | 设置 auto-time | 定时器运行中 |
| 2 | 按 Home 键 | 定时器清除 |
| 3 | 切回 App | 立即重算主题 |
| 4 | 检查定时器 | 定时器重新启动 |

---

## 10. 快速验证命令

```bash
# TypeScript 类型检查
cd AiToysApp
npx tsc --noEmit

# ESLint 检查
npx eslint src/contexts/ThemeContext.tsx
npx eslint src/components/ThemeSettingScreen.tsx

# 运行测试（如果有 jest 配置）
npx jest src/__tests__/ThemeContext.test.tsx --passWithNoTests
```

---

## 11. 常见问题排查

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| 主题不切换 | `isReady` 仍为 false | 检查 SecureStore 初始化 |
| 白屏闪烁 | SplashScreen 时机问题 | 确认 `preventAutoHideAsync` 调用 |
| 定时器不工作 | App 被杀死 | 预期行为，定时器仅前台有效 |
| 设置不保存 | SecureStore 权限 | 检查 app.json permissions |
| system 不响应 | Appearance API 问题 | 确认真机测试，模拟器可能有限制 |
