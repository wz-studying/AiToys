# AiToys

亲子 AI 玩具应用：面向儿童的习惯养成、情绪记录与对话陪伴，包含 Expo 客户端和 Go 后端。

## 项目说明

### 应用做什么

AiToys 是一个给家庭使用的儿童成长应用，主要能力包括：

- **习惯打卡**：创建习惯任务、每日打卡、连续天数与完成度统计。
- **情绪记录**：记录孩子的情绪，按日、周、月查看情绪分布与趋势。
- **AI 对话**：孩子与 AI 玩偶对话，支持语音消息、会话列表与统计。
- **成长报告**：自动生成周报与月报，汇总习惯、情绪与积分变化。
- **积分与兑换**：完成任务获得积分，可兑换奖励。
- **设备与家长端**：绑定玩具设备，家长查看绑定记录、提醒与孩子档案。
- **姿态与语音**：通过设备上报的姿态数据和语音交互扩展陪伴场景。

后端同时承担鉴权、数据汇总与数据保留清理：每日统计任务把前一天的业务数据写入 `child_daily_stats`，数据保留任务按 `data_retention_policy` 配置归档或删除过期数据。

### 技术选型原因

| 部分 | 技术 | 原因 |
| --- | --- | --- |
| 客户端 | Expo + React Native | 一套代码同时运行在 iOS、Android 与 Web，设备能力（音频、BLE、通知）有成熟模块 |
| 路由 | expo-router | 基于文件的路由，页面结构与目录一致，便于按功能拆分 |
| 状态 | zustand | 轻量，无样板代码，适合按业务域拆成多个 store |
| 后端 | Go + Gin | 编译期类型安全、并发处理长连接（WebSocket）与定时任务成本低 |
| 数据访问 | GORM + pgx | 常用 CRUD 走 GORM，统计函数等复杂 SQL 直接写原生语句 |
| 数据库 | PostgreSQL | 需要事务、触发器、存储过程与窗口函数来支撑统计汇总 |
| 迁移 | goose | SQL 迁移可读可审，版本号顺序执行 |

### 面临的挑战

- **儿童数据的最小化与保留**：聊天、习惯和姿态数据量大且敏感，需要按策略定期归档和清理，而不是无限保留。
- **多端一致性**：同一份业务逻辑要同时服务原生端与 Web 端，部分 API（如阴影、指针事件）在两端表现不同，需要按平台区分。
- **路由目录的边界**：expo-router 会把 `src/app` 下所有文件当成路由，非路由代码必须放在目录之外，否则会被注册成页面。
- **统计的幂等性**：每日汇总函数按 `(child_id, stat_date)` 更新，重复执行不会产生重复行。

### 后续方向

- 缓存与读写分离：当前统计查询直接读主库，后续可引入缓存与只读副本。
- AI 推理迁到服务端：目前部分推理逻辑在客户端，后续统一由后端提供。
- 前端组件库与主题统一：收敛重复的样式与组件实现。

## 如何安装和运行

### 环境要求

| 依赖 | 版本 |
| --- | --- |
| Go | 1.23+ |
| Node.js | 22 |
| PostgreSQL | 14+ |
| pnpm | 12.5.1（脚本会自动准备） |

### 后端

1. 进入后端目录：

   ```
   cd AiToysApi
   ```

2. 复制配置模板并填写真实值：

   ```
   copy config\.env.example config\.env
   ```

   `config\.env` 保存敏感配置，不提交 Git。`JWT_SECRET` 至少 32 位随机字符，缺失时服务拒绝启动。

3. 确保 PostgreSQL 与 Redis 已启动，并且 `config\.env` 中的库存在。

4. 执行数据库迁移：

   ```
   go run ./cmd/migrate up
   ```

5. 启动服务：

   ```
   启动后端.bat
   ```

   脚本会加载 `config\.env`、执行 `go fmt`、编译 `aitoysapi.exe` 并运行。
   服务默认监听 `http://localhost:8080`，健康检查 `http://localhost:8080/health`。
   `APP_ENV` 选择配置文件：`dev`（默认）读取 `config\dev.yml`，`prod` 读取 `config\prod.yml`。

### 客户端

1. 进入客户端目录并安装依赖（首次）：

   ```
   cd AiToysApp
   pnpm install
   ```

2. 启动：

   ```
   启动前端.bat
   ```

   脚本会准备 pnpm、安装依赖、执行 `tsc --noEmit`，然后运行 Expo。
   没有 pnpm 时依次尝试 `corepack` 与 `npm exec pnpm@12.5.1`，不需要全局安装。

3. 访问方式：

   - Web：http://localhost:8081
   - 手机（Expo Go）：扫描终端输出的 QR 码

   客户端连接的后端地址需要在客户端配置中指向本地或远程 API 服务。

## 如何使用

### 身份认证

除注册、登录和健康检查外，后端接口都需要 JWT：

1. 注册或登录后获取访问令牌与刷新令牌。
2. 请求时带上请求头：

   ```
   Authorization: Bearer <access_token>
   ```

   访问令牌默认 24 小时有效，刷新令牌默认 30 天有效，可通过 `JWT_TTL_SECONDS`、`JWT_REFRESH_TTL_SECONDS` 调整。过期后使用刷新接口换取新的访问令牌。

### 常见使用流程

1. **注册并绑定孩子**：创建家长账号，添加孩子档案。
2. **建立习惯**：在习惯页创建任务，设置周期与提醒。
3. **每日打卡**：完成习惯后打卡，获得积分。
4. **记录情绪**：在情绪页选择情绪并补充说明。
5. **与 AI 对话**：在对话页发起会话，可发送语音消息。
6. **查看报告**：在报告页查看本周、本月汇总。
7. **兑换奖励**：在积分页使用积分兑换。

### 后端接口示例

```
# 健康检查
curl http://localhost:8080/health

# 带令牌访问受保护接口
curl -H "Authorization: Bearer <access_token>" http://localhost:8080/api/...
```

具体路由定义见 `AiToysApi/router`。

### 开发界面

客户端运行在 Web 与原生端，界面由 Expo 开发服务器实时热更新。调试时可参考 `AiToysApp/src/app/debug` 下的调试页面。

> 目前仓库未包含运行截图。可运行 `启动前端.bat` 后自行截图补充到 `AiToysApp/assets/images`。

## 常用命令

### 客户端（在 `AiToysApp/` 下）

| 命令 | 作用 |
| --- | --- |
| `pnpm start` | 启动 Expo 开发服务器 |
| `pnpm run web` | 以 Web 方式启动 |
| `pnpm run android` / `pnpm run ios` | 原生构建并运行 |
| `pnpm exec tsc --noEmit` | 类型检查 |
| `pnpm test` | 单元测试（vitest） |

### 后端（在 `AiToysApi/` 下）

| 命令 | 作用 |
| --- | --- |
| `go build ./...` | 编译 |
| `go vet ./...` | 静态检查 |
| `go test ./...` | 测试 |
| `go run ./cmd/migrate up` | 应用全部迁移 |
| `go run ./cmd/migrate status` | 查看迁移状态 |
| `go run ./cmd/migrate down` | 回滚最近一次迁移 |

## 配置

后端配置分两层：

- `config/<APP_ENV>.yml`：非敏感结构配置（应用名、端口、连接池等），敏感值写成 `${VAR}` 占位符。
- `config/.env`：敏感值（数据库口令、Redis 密码、JWT 密钥等），启动时先加载并展开占位符。

配置项缺失或解析失败时服务直接报错退出，不会使用兜底默认值。
完整字段见 `AiToysApi/config/.env.example` 与 `AiToysApi/config/dev.yml`。

## 项目结构

```
AiToys/
├── AiToysApp/                 Expo 客户端
│   ├── src/app/               路由页面（expo-router）
│   ├── src/features/          按功能聚合的业务模块
│   ├── src/components/        通用组件
│   ├── src/store/             状态管理
│   ├── src/api/               后端接口封装
│   └── src/styles/            设计 token
├── AiToysApi/                 Go 后端
│   ├── cmd/migrate/           迁移入口
│   ├── handler/              HTTP 处理器
│   ├── service/              业务逻辑
│   ├── repository/           数据访问
│   ├── jobs/                 进程内定时任务（统计汇总、数据清理）
│   ├── migrations/           SQL 迁移
│   └── config/               配置文件
├── .github/workflows/        CI
└── 启动前端.bat / 启动后端.bat
```

`src/app` 只放路由文件；非路由模块放到 `src/features` 或 `src/components`，否则会被注册成页面。

## 数据库迁移

迁移文件位于 `AiToysApi/migrations`，由 goose 管理，按文件名序号递增：

```
00001_baseline.sql
00002_functions_and_seed.sql
00003_core_foreign_keys.sql
00004_remaining_foreign_keys.sql
00005_soft_delete_parent_guard.sql
00006_token_revocation.sql
```

新增迁移时按序号命名，不要修改已应用的迁移。

## 持续集成

- `.github/workflows/go.yml`：后端 `go vet`、`go build`、`go test`。
- `.github/workflows/app.yml`：客户端 `tsc --noEmit` 与 `pnpm test`。

## 贡献

开发规范见 `.cursorrules`，包括提交信息格式、注释风格与代码组织规则。
