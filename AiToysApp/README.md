# AiToysApp

面向家长的AI陪伴智能玩具移动端客户端（React Native + Expo）

针对儿童/少年群体提供早教引导、习惯养成、坐姿视觉监测能力，以AI对话+积分激励形成正向成长闭环。

## 配套工程说明

1. 后端服务：`AiToysApi`（Go语言）提供用户、设备、AI大模型、任务积分、姿态监测数据接口
2. 硬件通信规范：上级目录 `AiToys.md`，定义玩具蓝牙报文、姿态监测硬件交互协议
3. AI业务规则：本项目 `AGENTS.md`，定义儿童对话智能体、任务判定、话术过滤逻辑
4. 前端编码规范：本项目 `CLAUDE.md`，Cursor AI 辅助开发强制约束文档

## 一、开发前置环境

- Node.js 最低版本：v24.11.1
- 项目框架：React Native + Expo
- 包管理器：pnpm

## 二、项目启动 & 打包命令

进入前端根目录 `AiToysApp` 执行：

### 1. 安装依赖

```bash
pnpm install
```

### 2. 启动开发服务器

```bash
pnpm start
```

### 3. 项目结构

```
AiToysApp/
├── .claude        # Cursor AI 辅助开发配置、提示词规则
├── .vscode        # 团队统一 VSCode 编辑器配置
├── assets         # 静态资源：图标、儿童插画、音频、引导素材
├── node_modules   # pnpm 第三方依赖（.gitignore 忽略，不上传仓库）
├── scripts        # 自动化脚本：素材批量处理、设备模拟脚本
├── src            # 核心业务源码
│   ├── pages      # 全页面（家长登录、儿童档案、设备绑定、打卡日历、积分中心、姿态监测）
│   ├── components # 通用业务组件：对话气泡、打卡卡片、积分弹窗、姿态预警提示
│   ├── api        # 后端接口请求封装，DTO 与 AiToysApi 后端字段对齐
│   ├── store      # 全局状态：设备连接、儿童档案、AI对话上下文、积分数据
│   ├── ble        # 蓝牙硬件通信工具（玩具连接、指令下发、姿态数据接收）
│   ├── aiAgent    # AI对话逻辑封装、任务完成判定、儿童话术过滤
│   ├── utils      # 通用工具：日期处理、积分计算、姿态识别数据解析、消息通知
│   ├── types      # 全局TS类型定义：设备、对话、打卡任务、积分、姿态监测实体
├── .gitignore     # Git 提交忽略清单
├── app.json       # Expo 全局配置、应用权限、蓝牙/摄像头通知权限声明
├── package.json   # 项目依赖、工程脚本定义
├── pnpm-lock.yaml # pnpm 依赖锁定文件，统一团队依赖版本
├── tsconfig.json  # TypeScript 类型编译、路径别名配置

# 核心规范文档
├── README.md      # 项目总说明文档（本文档）
├── AGENTS.md      # AI智能体业务规范：对话角色、任务判定逻辑、儿童交互规则
├── CLAUDE.md      # Cursor AI 前端编码强制约束，所有生成代码需严格遵守
├── LICENSE        # 项目开源协议说明
```
