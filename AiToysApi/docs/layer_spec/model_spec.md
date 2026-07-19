# Model 层规范（Go 版本）

## 1、类型命名规范

| 类型 | 命名规则 | 示例 |
|------|----------|------|
| 数据库实体 | `XxxDOEntity` | `UserDOEntity`, `OrderDOEntity` |
| 查询入参 | `XxxQueryReq` | `UserQueryReq` |
| 新增入参 | `XxxCreateReq` | `UserCreateReq` |
| 修改入参 | `XxxUpdateReq` | `UserUpdateReq` |
| 返回出参 | `XxxResp` / `XxxVO` | `UserResp`, `UserVO` |
| 枚举类型 | `XxxStatus` / `XxxType` | `OrderStatus` |

## 2、数据库表 & 字段映射

- 数据库表名：下划线小写（sys_user）
- 数据库字段：全小写下划线（user_name）
- Go 结构体：大驼峰（UserName）
- JSON 序列化：小驼峰或蛇形

## 3、公共审计字段

所有实体必须包含：

- ID：主键
- CreatedAt：创建时间
- UpdatedAt：更新时间
- CreatedBy：创建人
- UpdatedBy：更新人
- DeletedAt：软删除标记

## 4、字段类型约束

| 字段类型 | Go 类型 | 禁止使用 |
|----------|---------|----------|
| 金额 | decimal.Decimal | float32/float64 |
| 业务时间 | time.Time | - |
| 状态标识 | int | string |
| 短文本 | string | - |
| 长文本备注 | string | - |
| 外键 ID | int64 | int |

## 5、枚举规范

- 数字状态必须创建枚举，禁止硬编码 0、1、2
- 枚举结构：code（存库数字）、desc（展示文字）
- 必须提供 GetByCode 方法

## 6、DTO/VO 转换规则

- Entity 仅做数据库映射，禁止添加业务方法
- DTO 不包含 id（新增）或必须包含 id（修改）
- VO 可包含关联字段和脱敏字段
- Entity 禁止直接返回给前端

## 7、安全脱敏规则

| 字段 | Entity 存储 | VO 返回 | Req 入参 |
|------|-------------|---------|----------|
| 手机号 | 完整 | 脱敏 | 接收原值 |
| 身份证 | 完整 | 脱敏 | 接收原值 |
| 银行卡 | 完整 | 脱敏 | 接收原值 |
| 密码 | 加密密文 | 不返回 | 接收原值 |

## 8、禁止行为清单

1. 实体同时映射多张表
2. 实体中写业务逻辑方法
3. 删除公共审计字段
4. VO/DTO 继承 Entity
5. 使用 float 存储金额
6. 物理删除（必须软删除）
7. 硬编码状态数字
8. 前端传入审计字段
9. 一张表对应一个实体：每个数据库表只能有一个对应的实体结构，公共审计字段需冗余写在每个实体中，禁止使用基类继承方式

## 9、命名规范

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
