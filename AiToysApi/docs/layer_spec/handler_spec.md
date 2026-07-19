# Handler 层规范（Go 版本）

## 1、职责定义

Handler 仅负责：请求接收、参数校验、调用 Service、组装返回结果、异常转发。

## 2、禁止行为

- 禁止写 SQL、操作数据库
- 禁止操作 Redis
- 禁止包含业务逻辑判断
- 禁止事务控制
- 禁止直接返回 Entity（必须转换为 VO）

## 3、允许行为

- 接收 http/grpc 请求
- 参数基本校验
- 调用 Service 方法
- 统一响应封装
- 日志埋点

## 4、层调用规则

```
Handler → Service → Repository
```

- 禁止反向调用
- 禁止 Handler 直接操作 Repository

## 5、参数规范

- 零散参数必须封装为 DTO
- 入参校验使用 gin 的 ShouldBind 或 validator
- 禁止直接将前端参数透传给 Service

## 6、禁止行为清单

1. Handler 内部编写 SQL
2. Handler 直接操作数据库
3. Handler 直接操作 Redis
4. Handler 包含复杂业务逻辑
5. Handler 返回 Entity 而非 VO
6. Handler 处理事务

## 7、命名规范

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
