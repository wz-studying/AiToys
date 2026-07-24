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