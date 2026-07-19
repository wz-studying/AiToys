# Repository 层规范（Go 版本）

## 1、职责定义

Repository 仅负责数据库操作。

## 2、禁止行为

- 禁止编写业务逻辑判断
- 禁止参数校验
- 禁止数据类型转换
- 禁止缓存读写
- 禁止调用第三方服务

## 3、依赖方向

- 仅依赖数据库驱动/GORM/XORM/SQLx
- 禁止导入 Service 层
- 禁止导入 Handler 层

## 4、数据流转规则

- 入参：DTO / Query / Entity
- 出参：Entity
- 禁止返回 VO

## 5、审计字段约束

所有表必须包含：

- id：主键
- created_by：创建人
- created_at：创建时间
- updated_by：更新人
- updated_at：更新时间
- deleted_at：软删除

## 6、软删除规则

- 查询自动拼接 `WHERE deleted_at IS NULL`
- 删除使用 UPDATE 设置 deleted_at
- 禁止物理删除

## 7、CRUD 约束

### 新增

- 使用批量插入接口
- 禁止循环单条 insert

### 更新

- 必须带 WHERE 条件
- 必须刷新 updated_by / updated_at
- 禁止无条件全表更新

### 查询

- 分页查询必须加 LIMIT
- 禁止 SELECT *
- 使用占位符防止 SQL 注入

### 删除

- 强制逻辑删除
- 禁止无条件删除

## 8、返回值约束

| 场景 | 返回类型 |
|------|----------|
| 单条查询 | *Entity 或 nil |
| 列表查询 | []*Entity 或 [] |
| 分页查询 | ([]*Entity, int64) |
| 统计 | int64 |

## 9、事务约束

- 禁止在 Repository 层控制事务
- 事务由 Service 层使用 db.Transaction() 控制

## 10、禁止行为清单

1. Repository 包含业务判断
2. Repository 包含参数校验
3. Repository 依赖 Service/Handler
4. 硬编码 DELETE 语句
5. SELECT * 查询
6. 字符串拼接参数
7. 无条件 UPDATE/DELETE
8. 循环单条 INSERT
9. 查询未携带软删除条件
10. Repository 层操作 Redis

## 11、命名规范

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
