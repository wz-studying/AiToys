# Utils 工具层规范（Go 版本）

## 1、目录划分

```
pkg/
├── utils/              # 通用工具
│   ├── crypto/         # 加解密
│   ├── fmt/            # 格式化
│   ├── regex/          # 正则校验
│   ├── str/            # 字符串
│   ├── time/           # 时间
│   ├── slice/          # 切片
│   └── response/       # 响应
├── constant/           # 常量枚举
├── config/            # 配置读取
└── errors/             # 错误定义
```

## 2、职责约束

- 仅存放无业务耦合的通用工具
- 禁止写入业务专属逻辑
- 单文件只处理一类能力

## 3、命名规范

| 类型 | 命名规则 | 示例 |
|------|----------|------|
| 工具文件 | 小写下划线 | time_util.go |
| 常量文件 | xxx_const.go | errors_const.go |
| 函数 | 动词+名词 | GetUserByID, FormatDate |

## 4、函数设计原则

- 单一职责：每个函数只做一件事
- 纯函数优先：无外部依赖、无副作用
- 参数控制：≥4 个参数封装为结构体
- 兜底容错：空值不抛异常，返回默认值

## 5、类型约束

- 必须定义入参类型、返回值类型
- 禁止 any 泛滥，必须使用具体类型或泛型约束
- 切片/Map 必须使用具体类型

## 6、导出规则

- 仅导出需要被外部包使用的函数和类型
- 禁止导出内部实现细节
- 禁止包级初始化副作用

## 7、注释要求

- 文件头部：用途、适用场景
- 公开函数：参数说明、返回值说明
- 复杂逻辑：行内注释说明算法思路

## 8、性能约束

- 递归函数设置最大深度限制
- 避免循环中创建大量临时对象
- 高频调用函数做性能优化

## 9、禁止行为清单

1. 耦合业务接口/业务状态
2. 硬编码业务 ID/业务枚举
3. 直接操作数据库/缓存
4. 全局状态变量污染
5. 单函数超 80 行未拆分
6. 魔术数字/无注释正则
7. 导出 any 无约束
8. 包级初始化副作用
9. 不处理 error 返回值

## 10、命名规范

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
