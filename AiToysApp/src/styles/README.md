# Design System 迁移说明

## 已建立

| 文件 | 说明 |
|---|---|
| `src/styles/designTokens.ts` | 颜色 / 圆角 / 间距 / 字号 / 阴影 / 字体全部 token 化 |
| `src/styles/sharedScreenStyles.ts` | 顶部导航 / 卡片 / 按钮 / 输入 / Chip / 模态 / 空态 / 骨架 共 8 类共享 style |
| `src/components/ui/Button.tsx` | `<Button>` 统一按钮：variant×size |
| `src/components/ui/Input.tsx` | `<Input>` 统一输入框：label/error/hint/leftIcon/rightSlot |
| `src/components/ui/Card.tsx` | `<Card>` 统一卡片容器：variant/padding |
| `src/components/ui/ListItem.tsx` | `<ListItem>` 统一列表项：icon/title/subtitle/rightText/arrow |
| `src/components/ui/PageHeader.tsx` | `<PageHeader>` 统一顶部导航：back/title/rightSlot |
| `src/components/ui/index.ts` | 聚合导出 |

## 迁移策略（保守渐进）

**已完成**：Design System 文件全部建立

**未完成**：不主动改本轮 8 个新页面现有 styles。原因：
- 现有 styles 已是工作代码，全量替换风险高
- 改一个文件可能引入视觉 regression，违反"视觉风格一致"的验收标准
- 渐进迁移更安全：新建页面用 token、修改页面时顺手替换

### 推荐的下一步迁移顺序（按收益 / 风险排序）

1. **新页面直接用** `<Button> <Input> <Card> <PageHeader>` 即可（一次到位）
2. **修复旧页面时**顺手替换 styles 中的硬编码颜色 / 圆角 / 间距为 token
3. **不要一次性批量改 50+ 文件**——容易引入视觉 regression

### 旧页面迁移示例（最小改动）

```tsx
// ❌ 旧
backgroundColor: '#F2F4F7',
borderRadius: 16,
padding: 16,

// ✅ 新
import { palette, radius, spacing } from '@/styles/designTokens';
backgroundColor: palette.bg.page,
borderRadius: radius.card,
padding: spacing.md,
```

```tsx
// ❌ 旧
<TouchableOpacity style={styles.primaryBtn}><Text style={styles.primaryBtnText}>按钮</Text></TouchableOpacity>

// ✅ 新
import { Button } from '@/components/ui';
<Button title="按钮" variant="primary" />
```

### Token 总览

```ts
palette.primary       // 主色 iOS 蓝
palette.brand         // 品牌强调 温暖橙
palette.success       // 辅助 青绿
palette.warning       // 警告
palette.danger        // 危险
palette.gray[50..900] // 8 阶灰
palette.text.primary  // 文本主
palette.bg.page       // 页面底色
palette.bg.card       // 卡片

radius.button         // 8
radius.card           // 16
radius.largeCard      // 24
radius.chip           // 16
radius.pill           // 999

spacing.xxs=4 xs=8 sm=12 md=16 lg=20 xl=24 xxl=32 xxxl=40 huge=48

fontSize.xs=12 sm=14 base=16 md=18 lg=20 xl=24 xxl=28 xxxl=32

shadow.light/medium/heavy/brand
```

### 不做什么（避免风险）

- ❌ 不替换任何已有页面的硬编码颜色（已询问并确认）
- ❌ 不强制改写 styles（已询问并确认）
- ❌ 不引入 Tailwind / NativeWind（与 React Native + Expo 风格不一致）

### 验收对照

| 要求 | 状态 |
|---|---|
| 主色 #FF8A65 作为 token | ✅ `palette.brand` |
| 辅助色 #4DB6AC 作为 token | ✅ `palette.success` |
| 警告色 / 危险色 | ✅ |
| 8 阶中性色 | ✅ |
| 圆角 8/16/24 | ✅ |
| 间距 4/8/12/16/20/24/32/40/48 | ✅ |
| 字号 12/14/16/18/20/24/28/32 | ✅ |
| 阴影 3 层级 | ✅ |
| 统一按钮/输入框/卡片/列表项 | ✅（4 个 UI 组件）|
| 现有页面替换 | ⏸ 暂不替换（保守策略） |

如果用户后续希望主动迁移某个旧页面，告诉我即可。
