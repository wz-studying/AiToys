# Config 层规范（Go 版本）

## 1、核心强制规则

- 每个业务模块/配置独立一个配置文件（如 `user.yaml`、`order.yaml`）
- 禁止将多个模块配置合并到同一文件
- 禁止在业务配置文件中混入其他模块内容

## 2、文件命名规范

- 配置文件使用 `.yaml` 或 `.yml` 后缀
- 文件名与业务模块名称一致
- 主配置入口仅包含公共配置和 import 引用

## 3、配置读取规范

- 使用 Viper 作为配置管理库
- 配置值必须绑定到结构体，禁止直接使用 map[string]interface{}
- 环境变量统一使用 `viper.SetEnvPrefix()` 前缀

## 4、环境隔离

- 开发环境：`config.yaml` + `.env.dev`
- 生产环境：`config.yaml` + `.env.prod`
- 敏感配置（密码、密钥）必须通过环境变量注入

## 5、禁止行为

- 禁止硬编码配置值
- 禁止在代码中拼接配置路径
- 禁止配置热更新在运行时自行加载

## 6、命名规范

**各层文件命名规范：**

| 层 | 后缀 | 示例 |
|---|------|------|
| Model/Entity | `_entity.go` | `user_entity.go` |
| Model/DTO | `_dto.go` | `user_dto.go` |
| Model/VO | `_vo.go` | `user_vo.go` |
| Model/枚举 | `_enum.go` | `status_enum.go` |
| Handler | `_handler.go` | `user_handler.go` |
| Service | `_service.go` | `user_service.go` |
| Repository | `_repository.go` | `user_repository.go` |
| Manage | `_manage.go` | `order_manage.go` |
| Middleware | `_middleware.go` | `auth_middleware.go` |
| Config | `.yaml` / `.yml` | `user.yaml` |
| Utils | `_util.go` | `time_util.go` |
