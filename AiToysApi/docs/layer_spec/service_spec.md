# Service 层规范（Go 版本）

## 1、职责定义

Service 层处理：业务规则校验、数据组装、流程编排、计算逻辑、第三方调用、缓存控制、幂等校验、数据脱敏。

## 2、禁止职责

- 禁止写 SQL
- 禁止直接操作数据库
- 禁止处理 HTTP 请求/响应
- 禁止封装统一返回体
- 禁止参数基础校验

## 3、允许依赖

- Repository
- 其他 Service
- Utils 工具类
- 第三方 Client
- Redis 缓存
- 分布式锁
- MQ 生产者
- 常量枚举

## 4、禁止依赖

- Handler/Controller
- 中间件
- HTTP 请求对象

## 5、入参规范

- 对外接口、批量、复杂操作：强制使用 DTO
- 简单 ID 查询：允许传 int64
- 禁止两个及以上零散基础参数混合传参

## 6、出参规范

| 场景 | 返回类型 |
|------|----------|
| 查询单条 | *Resp 或 nil |
| 查询列表 | []*Resp 或 [] |
| 分页查询 | (*List, int64) |
| 新增 | *Resp |
| 更新/删除 | error |
| 统计 | int64 |

## 7、事务管理

- 使用 db.Transaction() 控制事务
- 事务内禁止：长耗时查询、文件 IO、远程调用、MQ 发送

## 8、异常处理

- 查询单条无数据：返回 nil
- 查询列表无数据：返回空切片
- 业务校验不通过：返回 error

## 9、缓存规范

- 查询流程：缓存 → DB → 回填缓存
- 更新流程：DB 更新成功 → 删除缓存
- Key 命名：`{环境}:{模块}:{业务}:{ID}`
- 必须设置过期时间

## 10、分布式锁

- Key 格式：`lock:{模块}:{业务}:{ID}`
- 使用 defer 解锁
- 默认过期 10 秒，最长 60 秒

## 11、代码约束

- 单方法不超过 50 行
- 单类不超过 1000 行
- 禁止魔术数字、硬编码文案

## 12、禁止行为清单

1. new Repository/Service 实例
2. 返回 Entity 而非 VO
3. 循环内嵌套 DB/Redis 查询
4. 代码内拼接 SQL
5. 事务内执行远程调用
6. return nil 代表失败
7. 硬编码错误码/文案
8. 反向调用 Handler
9. 批量数据不分批
10. Redis key 无过期时间

## 13、命名规范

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
