# 主题系统开发注意事项

## 目录
1. [web 模拟器调试](#1-web-模拟器调试-prefers-color-scheme)
2. [auto-time 在 web 环境](#2-auto-time-在-web-也生效)
3. [原生控件适配](#3-原生控件需要手动适配)
4. [模态弹窗注意事项](#4-模态弹窗注意事项)
5. [本地存储 vs 后端存储](#5-什么时候需要后端数据库存主题)
6. [后端同步实现示例](#6-后端同步实现示例)

---

## 1. web 模拟器调试 prefers-color-scheme

### Chrome DevTools 模拟

```
1. 打开 Chrome DevTools (F12)
2. 按 Cmd+Shift+P (Mac) 或 Ctrl+Shift+P (Windows) 打开命令面板
3. 输入 "Show Rendering"
4. 在 Rendering 面板中找到 "Emulate CSS media feature prefers-color-scheme"
5. 选择 "prefers-color-scheme: light" 或 "prefers-color-scheme: dark"
```

### 浏览器扩展

推荐安装 Chrome 扩展 **"Dark Reader"** 或 **"Night Eye"**：
- 可以快速切换网页的深浅色模式
- 有助于测试 system 模式的响应

### 命令行启动带深色参数

```bash
# macOS
# 启用深色模式启动
defaults write com.apple.dt.Xcode IDEPreferMacCatalystUI -bool false

# Windows (PowerShell)
# 切换 Windows 主题
Set-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize" -Name "AppsUseLightTheme" -Value 0
```

### React Native web 特殊说明

```tsx
// 在 web 环境下，Appearance.getColorScheme() 会读取 CSS 媒体查询
// 可以通过动态修改 <html> 或 <body> 的 class 来测试

// 例如在 public/index.html 中添加：
// <script>
//   // 检测系统主题并添加到 body class
//   const theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
//   document.body.className = theme;
// </script>
```

---

## 2. auto-time 在 web 也生效

auto-time 模式使用 `new Date().getHours()` 获取本地时间，这在所有平台（包括 web）都有效。

### Web 环境时间检测

```tsx
// ThemeContext.tsx 中的实现
function getCurrentHour(): number {
  return new Date().getHours(); // 读取浏览器本地时间，web 环境完全支持
}

// 注意：web 环境下刷新页面会重新读取时间
// 不会出现"页面打开后时间变化但主题不变"的问题
```

### Web 环境下的定时器

```tsx
// auto-time 模式的 60 秒检测定时器在 web 环境同样生效
// 使用 setInterval 实现，web 环境下有 tab 切换节流

// 建议在 Web 环境下使用 Page Visibility API 进行优化：
useEffect(() => {
  if (typeof document !== 'undefined') {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // 页面隐藏，暂停检测
      } else {
        // 页面可见，立即检测一次
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }
}, []);
```

---

## 3. 原生控件需要手动适配

以下 React Native 原生控件**不会自动响应**主题变化，需要手动处理：

### 需要适配的控件

| 控件 | 问题 | 解决方案 |
|------|------|----------|
| `Switch` | track 颜色在深色模式下可能不可见 | 使用自定义 Switch 组件 |
| `TextInput` | placeholder 颜色 | 使用 `placeholderTextColor` |
| `DateTimePicker` | 弹窗颜色 | 使用第三方支持主题的 picker |
| `ActionSheetIOS` | iOS 原生 action sheet | 使用 `@expo/react-native-action-sheet` 或自定义 Modal |
| `Modal` 底部弹出 | 部分平台原生样式 | 使用自定义动画 Modal |
| `WebView` | 网页内容 | 通过 `injectedJavaScript` 注入主题切换脚本 |
| `Video` | 播放器控件 | 使用支持主题的播放器组件 |
| `MapView` | 地图样式 | 切换 `mapStyle` 属性 |
| `FastImage` / `Image` | - | 通常无需处理 |

### Switch 适配示例

```tsx
// components/ThemedSwitch.tsx
import { Switch, Platform } from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';

export function ThemedSwitch({ value, onValueChange, ...props }: SwitchProps) {
  const { theme } = useTheme();

  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{
        false: theme.colors.border,
        true: theme.colors.primary,
      }}
      thumbColor={Platform.OS === 'android' ? '#ffffff' : undefined}
      ios_backgroundColor={theme.colors.border}
      {...props}
    />
  );
}
```

### TextInput 适配

```tsx
<TextInput
  placeholder="请输入..."
  placeholderTextColor={theme.colors.textTertiary}
  style={{
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  }}
/>
```

---

## 4. 模态弹窗注意事项

### 模态弹窗的主题同步

当使用 Modal 组件时，确保内部组件能正确响应主题：

```tsx
// ✅ 正确：Modal 内容会自动接收 ThemeContext
<Modal visible={visible}>
  <ThemedView style={{ flex: 1 }}>
    <Text>这会自动响应主题变化</Text>
  </ThemedView>
</Modal>

// ⚠️ 注意事项：如果 Modal 在 ThemeProvider 外部，需要确保样式适配两种主题
```

### 动画和转场

```tsx
// 深色模式下 Modal 背景应该是半透明深色
<Modal
  transparent
  animationType="fade"
  visible={visible}
  supportedOrientations={['portrait']}
>
  <View style={{
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)', // 深色遮罩
  }}>
    <ThemedView style={{ margin: 20, borderRadius: 16 }}>
      {/* 内容 */}
    </ThemedView>
  </View>
</Modal>
```

### Alert/Confirm 弹窗

```tsx
// 原生 Alert 在深色模式下通常会自动适配
// 如果需要自定义弹窗，使用自定义组件：

Alert.alert(
  '提示',
  '确定要切换主题吗？',
  [
    { text: '取消', style: 'cancel' },
    { text: '确定', style: 'destructive' },
  ]
);

// 注意：iOS 原生 Alert 颜色由系统控制，无法通过代码修改
// 如需完全自定义样式，使用自定义 Modal + View 实现
```

---

## 5. 什么时候需要后端数据库存主题

### 仅需本地存储（SecureStore）的情况

| 场景 | 说明 |
|------|------|
| 单一设备使用 | 用户只在一部手机上使用 App |
| 不需要跨设备同步 | 不要求换设备后保持一致 |
| 主题偏好非关键数据 | 即使丢失也不影响使用 |
| 离线优先 | App 主要在离线环境使用 |

**存储内容**：
- `app_theme_mode`: 'system' | 'light' | 'dark' | 'auto-time'
- `app_auto_time_start_hour`: 0-23
- `app_auto_time_end_hour`: 0-23

### 需要后端数据库的情况

| 场景 | 说明 |
|------|------|
| 多设备同步 | 用户在手机、平板等多设备使用 |
| 账号系统 | 需要登录，且主题与账号绑定 |
| 家庭共享 | 多用户共享同一设备 |
| 主题个性化数据 | 未来可能扩展更多自定义选项 |

**后端存储优势**：
- 换设备后自动同步主题设置
- 家庭账号可以统一管理儿童设备的主题
- 可以在服务器端批量推送主题更新

### 混合策略（推荐）

```
┌─────────────────────────────────────────────────────┐
│                    用户主题配置                        │
├───────────────────────┬─────────────────────────────┤
│     本地 (SecureStore) │       后端 (API)           │
├───────────────────────┼─────────────────────────────┤
│ • 当前设备临时状态     │ • 已登录用户的主题偏好       │
│ • 离线时的默认值       │ • 跨设备同步数据            │
│ • 快速读取（无网络）   │ • 账号绑定的主题设置        │
└───────────────────────┴─────────────────────────────┘

读取逻辑：优先从后端读取 → 缓存到本地 → 离线时使用本地
写入逻辑：更新后端 → 同时更新本地
```

---

## 6. 后端同步实现示例

### 数据库设计

#### MySQL 示例

```sql
-- users 表新增字段
ALTER TABLE users ADD COLUMN theme_mode ENUM('system', 'light', 'dark', 'auto-time') DEFAULT 'system';
ALTER TABLE users ADD COLUMN auto_time_start_hour TINYINT UNSIGNED DEFAULT 7;
ALTER TABLE users ADD COLUMN auto_time_end_hour TINYINT UNSIGNED DEFAULT 19;
ALTER TABLE users ADD COLUMN theme_updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- 创建索引
CREATE INDEX idx_users_theme ON users(theme_mode);

-- 或者创建独立的主题配置表（更灵活）
CREATE TABLE user_theme_configs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  theme_mode ENUM('system', 'light', 'dark', 'auto-time') DEFAULT 'system',
  auto_time_start_hour TINYINT UNSIGNED DEFAULT 7,
  auto_time_end_hour TINYINT UNSIGNED DEFAULT 19,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_user_id (user_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

#### MongoDB 示例

```javascript
// users collection
{
  _id: ObjectId("..."),
  phone: "13800138000",
  // ... 其他字段

  // 主题配置（嵌入文档）
  themeConfig: {
    mode: "auto-time",       // 'system' | 'light' | 'dark' | 'auto-time'
    autoTimeStartHour: 7,    // 0-23
    autoTimeEndHour: 19,     // 0-23
    updatedAt: ISODate("2026-08-12T10:00:00Z")
  }
}
```

---

### 前端同步服务示例

```tsx
// services/themeSync.ts

import * as SecureStore from 'expo-secure-store';
import { ThemeMode } from '@/contexts/ThemeContext';

// ============================================================
// 类型定义
// ============================================================

interface ThemeConfig {
  mode: ThemeMode;
  autoTimeStartHour: number;
  autoTimeEndHour: number;
}

interface SyncResult {
  success: boolean;
  data?: ThemeConfig;
  error?: string;
}

// ============================================================
// API 调用（根据你的后端框架调整）
// ============================================================

const API_BASE = process.env.EXPO_PUBLIC_API_BASE || 'https://api.aitoys.com';

/**
 * 从后端获取主题配置
 */
async function fetchThemeFromServer(userId: string): Promise<ThemeConfig | null> {
  try {
    const response = await fetch(`${API_BASE}/users/${userId}/theme`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // 'Authorization': `Bearer ${getAuthToken()}` // 如果需要认证
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return {
      mode: data.theme_mode || data.mode,
      autoTimeStartHour: data.auto_time_start_hour ?? data.autoTimeStartHour ?? 7,
      autoTimeEndHour: data.auto_time_end_hour ?? data.autoTimeEndHour ?? 19,
    };
  } catch (error) {
    console.error('[ThemeSync] Fetch failed:', error);
    return null;
  }
}

/**
 * 上传主题配置到后端
 */
async function uploadThemeToServer(userId: string, config: ThemeConfig): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/users/${userId}/theme`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        // 'Authorization': `Bearer ${getAuthToken()}`
      },
      body: JSON.stringify({
        theme_mode: config.mode,
        auto_time_start_hour: config.autoTimeStartHour,
        auto_time_end_hour: config.autoTimeEndHour,
      }),
    });

    return response.ok;
  } catch (error) {
    console.error('[ThemeSync] Upload failed:', error);
    return false;
  }
}

// ============================================================
// 本地存储键
// ============================================================

const LOCAL_STORAGE = {
  THEME_MODE: 'app_theme_mode',
  AUTO_TIME_START: 'app_auto_time_start_hour',
  AUTO_TIME_END: 'app_auto_time_end_hour',
  LAST_SYNC_TIME: 'theme_last_sync_time',
};

// ============================================================
// 同步服务
// ============================================================

/**
 * 加载主题配置（优先后端，fallback 本地）
 */
export async function loadThemeConfig(userId?: string): Promise<ThemeConfig> {
  // 1. 尝试从本地加载（默认配置）
  const localConfig = await loadLocalConfig();

  // 2. 如果有 userId，尝试从后端同步
  if (userId) {
    const serverConfig = await fetchThemeFromServer(userId);
    if (serverConfig) {
      // 后端有数据，使用后端数据（同时更新本地）
      await saveLocalConfig(serverConfig);
      await saveLastSyncTime(Date.now());
      return serverConfig;
    }
  }

  // 3. 使用本地配置
  return localConfig;
}

/**
 * 保存主题配置（同时更新本地和后端）
 */
export async function saveThemeConfig(
  config: ThemeConfig,
  userId?: string
): Promise<{ local: boolean; server: boolean }> {
  // 1. 先保存本地（确保离线可用）
  const localSuccess = await saveLocalConfig(config);

  // 2. 尝试同步到后端
  let serverSuccess = true;
  if (userId) {
    serverSuccess = await uploadThemeToServer(userId, config);
    if (serverSuccess) {
      await saveLastSyncTime(Date.now());
    }
  }

  return { local: localSuccess, server: serverSuccess };
}

/**
 * 本地保存
 */
async function loadLocalConfig(): Promise<ThemeConfig> {
  try {
    const [mode, start, end] = await Promise.all([
      SecureStore.getItemAsync(LOCAL_STORAGE.THEME_MODE),
      SecureStore.getItemAsync(LOCAL_STORAGE.AUTO_TIME_START),
      SecureStore.getItemAsync(LOCAL_STORAGE.AUTO_TIME_END),
    ]);

    return {
      mode: (mode as ThemeMode) || 'system',
      autoTimeStartHour: parseInt(start || '7', 10) || 7,
      autoTimeEndHour: parseInt(end || '19', 10) || 19,
    };
  } catch {
    return { mode: 'system', autoTimeStartHour: 7, autoTimeEndHour: 19 };
  }
}

async function saveLocalConfig(config: ThemeConfig): Promise<boolean> {
  try {
    await Promise.all([
      SecureStore.setItemAsync(LOCAL_STORAGE.THEME_MODE, config.mode),
      SecureStore.setItemAsync(LOCAL_STORAGE.AUTO_TIME_START, String(config.autoTimeStartHour)),
      SecureStore.setItemAsync(LOCAL_STORAGE.AUTO_TIME_END, String(config.autoTimeEndHour)),
    ]);
    return true;
  } catch {
    return false;
  }
}

async function saveLastSyncTime(time: number): Promise<void> {
  await SecureStore.setItemAsync(LOCAL_STORAGE.LAST_SYNC_TIME, String(time));
}

export async function getLastSyncTime(): Promise<number> {
  const time = await SecureStore.getItemAsync(LOCAL_STORAGE.LAST_SYNC_TIME);
  return time ? parseInt(time, 10) : 0;
}

// ============================================================
// 冲突解决策略
// ============================================================

/**
 * 冲突解决：后端优先 vs 本地优先
 *
 * 推荐策略：服务端优先（Server Wins）
 *
 * 理由：
 * 1. 服务器是单一数据源，避免多设备数据不一致
 * 2. 后端可以记录完整的修改历史
 * 3. 可以实现更复杂的业务规则（如家长管控儿童设备主题）
 *
 * 实现：
 * - 读取：后端为主，本地为缓存
 * - 写入：同时写入后端和本地，后端失败时保留本地变更
 * - 冲突：服务端数据覆盖本地，下次联网时同步
 */
export async function resolveConflict(
  local: ThemeConfig,
  server: ThemeConfig
): Promise<ThemeConfig> {
  // 使用服务器时间戳或服务端数据
  // 实际实现需要在服务端返回 updatedAt 字段

  return server; // 简单策略：服务端优先
}

// ============================================================
// 使用示例
// ============================================================

/**
 * 在 App 启动时调用
 */
export async function initializeTheme(userId?: string): Promise<ThemeConfig> {
  return loadThemeConfig(userId);
}

/**
 * 在主题设置变更时调用
 */
export async function updateTheme(
  config: ThemeConfig,
  userId?: string
): Promise<void> {
  const result = await saveThemeConfig(config, userId);

  if (!result.server) {
    // 后端同步失败，可以：
    // 1. 显示提示 "同步失败，稍后将自动重试"
    // 2. 将变更加入离线队列
    // 3. 标记为"待同步"状态
    console.warn('[ThemeSync] Server sync failed, will retry later');
  }
}

/**
 * 后台定时同步（可选）
 */
export async function backgroundSync(userId: string): Promise<void> {
  const lastSync = await getLastSyncTime();
  const now = Date.now();

  // 每 5 分钟同步一次
  if (now - lastSync < 5 * 60 * 1000) {
    return;
  }

  const localConfig = await loadLocalConfig();
  const serverConfig = await fetchThemeFromServer(userId);

  if (serverConfig) {
    // 检测是否有冲突
    const hasConflict =
      localConfig.mode !== serverConfig.mode ||
      localConfig.autoTimeStartHour !== serverConfig.autoTimeStartHour ||
      localConfig.autoTimeEndHour !== serverConfig.autoTimeEndHour;

    if (hasConflict) {
      const resolved = await resolveConflict(localConfig, serverConfig);
      await saveLocalConfig(resolved);
    }
  }

  await saveLastSyncTime(now);
}
```

---

### 后端 API 示例（Express.js）

```typescript
// server/routes/theme.ts

import express, { Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/auth';
import { db } from '../db';

const router = express.Router();

// 所有路由需要登录
router.use(authMiddleware);

// 获取主题配置
router.get('/users/:userId/theme', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    // 验证权限（只能查看自己的或家庭成员的主题）
    if (!canAccessTheme(req.user!.id, userId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const user = await db.query(
      'SELECT theme_mode, auto_time_start_hour, auto_time_end_hour, theme_updated_at FROM users WHERE id = ?',
      [userId]
    );

    if (!user.length) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      mode: user[0].theme_mode,
      autoTimeStartHour: user[0].auto_time_start_hour,
      autoTimeEndHour: user[0].auto_time_end_hour,
      updatedAt: user[0].theme_updated_at,
    });
  } catch (error) {
    console.error('[Theme API] Get error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 更新主题配置
router.put('/users/:userId/theme', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { mode, autoTimeStartHour, autoTimeEndHour } = req.body;

    // 验证权限
    if (!canAccessTheme(req.user!.id, userId)) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // 验证参数
    const validModes = ['system', 'light', 'dark', 'auto-time'];
    if (!validModes.includes(mode)) {
      return res.status(400).json({ error: 'Invalid theme mode' });
    }

    if (autoTimeStartHour < 0 || autoTimeStartHour > 23 ||
        autoTimeEndHour < 0 || autoTimeEndHour > 23) {
      return res.status(400).json({ error: 'Invalid hour value' });
    }

    // 更新数据库
    await db.query(
      `UPDATE users
       SET theme_mode = ?,
           auto_time_start_hour = ?,
           auto_time_end_hour = ?,
           theme_updated_at = NOW()
       WHERE id = ?`,
      [mode, autoTimeStartHour, autoTimeEndHour, userId]
    );

    // 如果是家庭账号，同步到儿童设备
    await syncToChildDevices(req.user!.id, {
      mode,
      autoTimeStartHour,
      autoTimeEndHour,
    });

    res.json({ success: true });
  } catch (error) {
    console.error('[Theme API] Update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// 权限检查函数
function canAccessTheme(currentUserId: string, targetUserId: string): boolean {
  // 自己的主题
  if (currentUserId === targetUserId) return true;

  // TODO: 实现家庭成员检查
  // 检查 currentUserId 是否是 targetUserId 的家长/家庭成员
  return false;
}

// 同步到儿童设备（推送通知等）
async function syncToChildDevices(
  parentId: string,
  themeConfig: { mode: string; autoTimeStartHour: number; autoTimeEndHour: number }
): Promise<void> {
  // TODO: 实现设备同步逻辑
  // 1. 查询家长名下的儿童设备
  // 2. 向每个设备推送主题更新通知
  // 3. 设备收到通知后更新本地配置
  console.log('[Theme] Syncing to child devices:', themeConfig);
}

export default router;
```

---

### 数据流图

```
┌─────────────────────────────────────────────────────────────────────┐
│                         主题同步数据流                                │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   ┌──────────┐                              ┌──────────┐          │
│   │  用户    │                              │  后端    │          │
│   │  操作    │                              │  数据库  │          │
│   └────┬─────┘                              └────┬─────┘          │
│        │                                         │                 │
│        │  1. setMode('dark')                   │                 │
│        ▼                                         │                 │
│   ┌─────────────┐                               │                 │
│   │  本地存储   │                               │                 │
│   │ SecureStore │                               │                 │
│   └──────┬──────┘                               │                 │
│          │                                       │                 │
│          │  2. 立即保存本地                      │                 │
│          │  ↓                                   │                 │
│          │  ┌─────────────────┐                 │                 │
│          │  │ theme_mode=dark │                 │                 │
│          │  │ ✓ 已保存        │                 │                 │
│          │  └─────────────────┘                 │                 │
│          │                                       │                 │
│          │  3. 异步同步后端                      │                 │
│          │  ─────────────────────────────────► │                 │
│          │                                       │                 │
│          │                              4. UPDATE users           │
│          │                              SET theme_mode='dark'    │
│          │                                       │                 │
│          │  5. 同步结果                          │                 │
│          │  ◄───────────────────────────────── │                 │
│          │                                       │                 │
│          │  ┌─────────────────┐                 │                 │
│          │  │ ⚠️ 同步失败    │                 │                 │
│          │  │ 稍后自动重试   │                 │                 │
│          │  └─────────────────┘                 │                 │
│          │                                       │                 │
│          │  6. 失败记录到队列                    │                 │
│          │  ↓                                   │                 │
│          │  ┌─────────────────┐                 │                 │
│          │  │ pending_sync[] │                 │                 │
│          │  │ - {time, data} │                 │                 │
│          │  └─────────────────┘                 │                 │
│          │                                       │                 │
│          │  7. 网络恢复时重试队列                │                 │
│          │  ─────────────────────────────────► │                 │
│          │                                       │                 │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                         多设备同步场景                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│   手机 App                          平板 App                         │
│   ┌─────────────┐                  ┌─────────────┐                  │
│   │ 主题: dark │                  │ 主题: light │  ← 冲突！        │
│   │ 最后同步:   │                  │ 最后同步:   │                  │
│   │ 10:00      │                  │ 09:55      │                  │
│   └─────────────┘                  └─────────────┘                  │
│          │                                 │                        │
│          │  1. 打开 App                   │ 1. 打开 App          │
│          │  2. 请求后端最新配置             │ 2. 请求后端最新配置   │
│          │  ─────────────────────────────► │                      │
│          │                                 │                      │
│          │                        ┌───────────────┐              │
│          │                        │ 后端数据库     │              │
│          │                        │ 最新值:        │              │
│          │                        │ theme: dark   │              │
│          │                        │ updated: 10:00│              │
│          │                        │ by: 手机       │              │
│          │                        └───────────────┘              │
│          │  3. 后端返回 dark             │ 3. 后端返回 dark       │
│          │  ◄─────────────────────────── │ ◄────────────────────  │
│          │                               │                        │
│          │  4. 使用dark (已是最新)        │ 4. 切换到 dark         │
│          │  5. 同步成功                   │ 5. 同步成功            │
│          │                               │                        │
│          │  ✓ 保持 dark                   │ ✓ 切换为 dark         │
│          └───────────────────────────────└────────────────────────┘
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## auto-time 模式补充说明

### 不使用日出日落的原因

当前 `auto-time` 实现使用**固定的开始/结束小时**，原因如下：

| 考虑因素 | 说明 |
|----------|------|
| 简化实现 | 不需要调用天气 API 或地理位置 |
| 离线可用 | 不依赖网络获取日出日落数据 |
| 用户控制 | 用户可以完全自定义切换时间 |
| 隐私 | 不需要获取用户地理位置 |

### 如需日出日落功能（可选扩展）

```tsx
// 扩展方案（不包含在当前实现中）

// 方案 A: 调用天气 API
async function getSunTimes(latitude: number, longitude: number): Promise<{ sunrise: number; sunset: number }> {
  // 使用 sunrise-sunset.org API (免费，无需 key)
  const response = await fetch(
    `https://api.sunrise-sunset.org/json?lat=${latitude}&lng=${longitude}&formatted=0`
  );
  const data = await response.json();

  if (data.status === 'OK') {
    const sunriseHour = new Date(data.results.sunrise).getHours();
    const sunsetHour = new Date(data.results.sunset).getHours();
    return { sunrise: sunriseHour, sunset: sunsetHour };
  }

  throw new Error('Failed to get sun times');
}

// 方案 B: 使用地理位置估算（简化版）
// 中国大概范围：北京约 6:30 日出，18:30 日落
// 可根据季节调整（夏令时等）

// 建议：如果需要此功能，作为独立可选模块实现，不影响核心主题系统
```

---

## 总结

| 功能 | 当前实现 | 状态 |
|------|----------|------|
| 四态主题模式 | ✅ | 完整 |
| SecureStore 持久化 | ✅ | 完整 |
| system 模式监听 | ✅ | 完整 |
| auto-time 定时器 | ✅ | 完整 |
| SplashScreen 处理 | ✅ | 完整 |
| 内存安全清理 | ✅ | 完整 |
| 后端同步服务 | ⚠️ | 示例代码 |
| 日出日落 | ❌ | 不在范围内 |
