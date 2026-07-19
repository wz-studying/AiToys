# Middleware 层规范（Go 版本）

## 1、核心原则

Middleware 仅处理横切面通用逻辑，禁止嵌入任何业务 CRUD、业务状态判断、业务枚举。

## 2、允许的通用逻辑

- 鉴权（Token 验证）
- 限流
- 访问日志
- 参数预处理
- 跨域处理
- 请求链路 ID
- 全局异常捕获
- 加解密

## 3、禁止的通用逻辑

- 订单状态流转判断
- 用户会员等级权益计算
- 商品库存扣减
- 业务错误提示文案

## 4、中间件数据访问约束

- 禁止直接操作 DB 执行业务 SQL
- 禁止直接读取 Redis 业务数据表
- 系统配置（IP 白名单、限流阈值）必须从配置文件读取

## 5、依赖解耦约束

- 中间件依赖必须通过构造函数注入
- 禁止使用全局静态方法
- 配置参数必须从配置文件读取，禁止硬编码

## 6、状态管理约束

- 禁止持有业务全局变量
- 临时状态必须存放在 Context 中
- 请求结束后自动销毁

## 7、禁止行为清单

1. 中间件内编写业务 SQL
2. 中间件内读取业务数据表
3. 中间件内包含业务枚举硬编码
4. 中间件内硬编码配置参数
5. 中间件持有业务全局变量
6. 中间件内进行业务状态判断

## 8、命名规范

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
