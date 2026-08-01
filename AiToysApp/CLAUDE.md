# CLAUDE.md AiToysApp 前端开发强制规范
## 文档用途
本文为 Cursor Agent 专用编码约束，所有生成/修改 AiToysApp（Expo RN 家长端）代码必须严格遵守；
禁止生成 Go、SQL、后端 Handler、数据库相关代码，仅输出 React Native + TypeScript 前端代码。
关联文档：README.md（工程总览）、AGENTS.md（AI智能体业务规则）、../AiToys.md（蓝牙硬件协议）

# 一、项目基础架构规范
## 1. src 固定分层目录（不允许随意新增/合并文件夹）
src/
├── pages # 全业务页面，按功能分文件夹
│ ├── Login # 登录 / 注册页
│ ├── ChildManage# 儿童档案管理
│ ├── DeviceBind # 玩具扫码绑定、设备监控
│ ├── AiChat # AI 对话聊天页
│ ├── HabitTask # 习惯任务、打卡日历
│ ├── Points # 积分中心、积分明细
│ ├── Posture # 坐姿监测、姿态报告
│ └── Notice # 预警消息通知
├── components
│ ├── common # 全局通用组件：按钮、弹窗、加载、空状态、输入框
│ └── business # 业务专属组件：对话气泡、打卡卡片、积分弹窗、姿态提示条
├── api # 后端 AiToysApi 请求封装，所有接口统一存放
│ ├── client.ts # 请求实例、拦截器（统一处理 401、报错、loading）
│ ├── child.ts # 儿童档案相关接口
│ ├── device.ts # 蓝牙设备接口
│ ├── aiChat.ts # AI 对话智能体接口
│ ├── habit.ts # 习惯打卡任务接口
│ ├── points.ts # 积分流水接口
│ └── posture.ts # 坐姿监测数据接口
├── ble # 蓝牙硬件通信工具（玩具连接、指令下发、姿态数据接收）
├── aiAgent # AI 对话业务逻辑封装、上下文组装、任务判定、敏感词过滤
├── store # 全局状态管理（Zustand/Redux，统一管理）
│ ├── useChildStore.ts # 当前儿童档案
│ ├── useDeviceStore.ts # 蓝牙设备连接状态
│ ├── useChatStore.ts # AI 对话上下文、历史记录
│ ├── useHabitStore.ts # 打卡任务、当日完成状态
│ ├── usePointsStore.ts # 用户积分、流水
│ └── useNoticeStore.ts # 预警通知列表
├── utils # 纯工具函数，无组件、无状态
│ ├── date.ts # 日历、时间格式化
│ ├── calc.ts # 积分计算、任务完成校验
│ ├── filter.ts # 儿童话术敏感词过滤
│ ├── storage.ts # 本地持久化缓存
│ └── toast.ts # 全局轻提示封装
└── types # 全局 TS 类型定义，禁止在页面零散写 type/interface
├── child.types.ts
├── device.types.ts
├── chat.types.ts
├── habit.types.ts
├── points.types.ts
├── posture.types.ts
└── api.response.ts # 后端统一返回体结构
### 目录强制规则
1. 页面只负责渲染、调用store/api，复杂业务逻辑抽离到 aiAgent / ble / utils，页面禁止写大量业务计算；
2. 通用交互逻辑全部封装 common 组件，禁止页面重复复制弹窗、加载、按钮样式；
3. 所有后端请求必须放入 api 目录，禁止页面内直接写 fetch/axios；
4. 硬件蓝牙相关代码仅允许在 ble 文件夹编写，页面只调用 ble 暴露的工具方法；

# 二、TypeScript 强制规范（零 any 容忍）
1. 所有接口入参、返回值、页面状态、硬件报文、AI对话实体，必须在 src/types 定义 interface；
2. 禁止使用 `any`、`object` 模糊类型，未知数据使用 `unknown` + 类型窄化；
3. 后端接口DTO必须与 AiToysApi handler_spec.md 字段名称、类型完全对齐；
4. 组件 Props 单独定义 interface，不内联、不省略类型；
5. 路径别名统一使用 tsconfig.json 配置的 `@/`，禁止多层相对路径 `../../`；
    ```ts
    // 正确
    import { ChildItem } from '@/types/child.types'
    // 禁止
    import { ChildItem } from '../../types/child.types'

# 三、前端代码变更铁律（2026-08-01 事故复盘后写入，永久生效）
> 背景：2026-07-31 夜间改动首页顶部的"抽屉式儿童档案"时，AI 使用了整文件 Write 重写 `src/app/(tabs)/index.tsx`，
> 一次性丢失了开发者本周累积的多个功能模块（约 800+ 字节有效逻辑、若干 import、state、回调、JSX 节点）。
> 因此本节作为最高优先级规则，违反任一条立即停止改动并向开发者确认。

## 3.1 工具调用强制约束
1. **禁止使用 Write 整文件覆写**——任何页面（含 `src/app/(tabs)/index.tsx`、其他 tabs、Modal、Drawer 等）一律禁止整文件重写。
   唯一允许的工具是 `StrReplace` / `Edit` 进行精准局部替换。
2. **单次会话允许的最大 StrReplace 次数 = 3 次**。
   超过 3 次的连续修改必须先停止，向开发者说明计划，得到明确"继续"指令后再继续。
   目的：防止 AI 在一次会话中改动过多导致整体失控。
3. **改之前必须先 Read 整个目标文件**（用 limit 也能接受，但要读足够多的范围确认上下文）。
4. **不允许删除任何 `import` 语句**——除非开发者明确说"可以删 X"。
   即使看起来没用，也要在删除前 Read 全文确认没有间接使用。
5. **不允许删除任何已存在的 `useState`、`useRef`、`useCallback`、`useMemo`**——同上。

## 3.2 改完强制汇报
每次 `StrReplace` / `Edit` 之后，**必须在回答里输出一段 diff 摘要**：
```
【本次改动 diff】
- 文件：相对/绝对路径
- 改动行范围：行 A - 行 B
- 关键变量新增/删除：[列出涉及的 state/ref/函数名]
- 关联依赖新增/删除：[列出涉及的 import]
- 备份建议：是否需要拷贝一份 .backup
```
不输出这段 diff 一律视为未完成，必须补齐后再结束本轮。

## 3.3 高危文件清单（每次改动前主动再 Read 一遍确认状态）
以下文件在本次事故中被损毁，禁止再用 Write 整文件覆写：
- `src/app/(tabs)/index.tsx` — 首页（含顶部儿童档案抽屉、仪表盘卡片、4宫格、设备状态）
- 任何体积 > 20KB 的 `.tsx` 页面文件

## 3.4 不确定时的默认行为
遇到以下情况，**直接放弃改动并提问**，不要自行决定：
1. 涉及 3 个以上 state 或 5 个以上 JSX 节点的改动。
2. 提示词是"优化"、"调整"、"完善"这类模糊词，没有具体改动点。
3. AI 自己都说"需要重写整个文件"——这种场景必须停下来改用 StrReplace。
4. 文件中存在大量早期写的 hook 逻辑、注释、特殊样式——删不得。

## 3.5 事后回滚路径（Cursor 不存档时使用）
当 AI 误用 Write 整文件覆写后，按顺序尝试找回：
1. Cursor IDE 内 `Ctrl+Shift+P` → `Cursor: Show History` → 文件级 history。
2. 文件系统 `C:\Users\吴文哲\AppData\Roaming\Cursor\Backups\`——Cursor 退出时存下的未保存 buffer。
3. 与开发者确认是否还有其它备份位置，不要自作主张。
4. 万一全无，**不要凭印象写一版"看起来差不多的"**，而是暂停重建。