# Manage 层规范（Go 版本）

## 1、职责定义

Manage 层负责：聚合多 Service、编排跨模块业务、事务管控、数据组装合并。

## 2、禁止行为

- 禁止直接注入 Repository
- 禁止单表 CRUD 逻辑
- 禁止接收前端原始 DTO
- 禁止直接操作 Redis
- 禁止参数基础校验

## 3、允许行为

- 跨 Service 流程编排
- 多 Service 数据聚合组装
- 统一事务边界定义
- 复杂数据转换整合
- 树形结构聚合

## 4、命名规范

- 使用 Manage 后缀
- 一个 Manage 只负责一类聚合业务
- 单类代码不超过 800 行

## 5、接口设计

- 推荐使用接口 + 实现分离
- 简单项目可直接使用结构体

## 6、禁止行为清单

1. Manage 直接注入 Repository
2. Manage 编写单表 CRUD
3. Manage 接收前端原始 DTO
4. Manage 直接操作 Redis
5. 一个 Manage 承担多个不相关业务
