AiToysApi/

├── config/                      # 仅存放YAML配置文件（纯配置、无代码）

│   ├── dev.yml                  # 开发环境配置

│   └── prod.yml                 # 生产商用配置

│

├── manage/                      # 工程管理核心层（全局管理器、配置加载、底层连接）

│   ├── \_\_init\_\_.py

│   ├── config/                  # 配置解析管理（加载yml、环境适配）

│   │   ├── \_\_init\_\_.py

│   │   └── config\_loader.py     # 全局配置加载器、参数解析、环境切换

│   └── database/                # 底层连接管理器（全局单例连接）

│       ├── \_\_init\_\_.py

│       ├── pg\_manager.py        # PostgreSQL连接池、会话管理、RLS上下文

│       └── redis\_manager.py     # Redis全局客户端、多DB隔离、连接管理

│

├── manager/                     # 统一管理器别名（兼容导入、工程标准）

│                                # 软链接/等效目录，保证导入统一性

│

├── utils/                       # 通用工具层（无状态、纯静态工具、全局复用）

│   ├── \_\_init\_\_.py

│   ├── crypto.py                # AES加解密、数据脱敏

│   ├── logger.py                # 结构化日志、日志脱敏、日志切割

│   ├── response.py              # 全局统一返回体、错误码封装

│   ├── page\_util.py             # 通用分页工具

│   ├── llm\_util.py              # 大模型隐私剥离、通用调用工具

│   └── scheduler\_util.py        # 定时任务基础工具

│

├── middleware/                  # 网关中间件层（全局前置拦截、安全底线）

│   ├── \_\_init\_\_.py

│   ├── auth\_middle.py           # 双体系鉴权、设备/家长身份校验

│   ├── limit\_middle.py          # 分级限流、防刷、成本管控

│   ├── risk\_middle.py           # 敏感词风控、越权二次校验、设备合法性校验

│   ├── crypto\_middle.py         # 请求报文加解密、传输脱敏

│   └── log\_middle.py            # 全链路请求日志、审计日志

│

├── model/                       # 数据模型根目录

│   ├── \_\_init\_\_.py

│   ├── entity/                  # 数据库ORM实体层

│   │   ├── \_\_init\_\_.py

│   │   ├── device\_entity.py     # 玩具设备ORM实体

│   │   ├── parent\_entity.py     # 家长用户ORM实体

│   │   ├── chat\_entity.py       # 对话记录ORM实体

│   │   └── risk\_entity.py       # 风控审计日志ORM实体

│   └── payload/                 # 接口入参出参模型层

│       ├── \_\_init\_\_.py

│       ├── chat\_payload.py      # 对话上传/查询/清空参数模型

│       ├── llm\_payload.py       # 大模型问答参数模型

│       ├── parent\_payload.py    # 家长登录/绑定/导出参数模型

│       └── admin\_payload.py     # 运维后台操作参数模型

│

├── repo/                        # 数据仓储层（按业务模块拆分，纯数据操作）

│   ├── \_\_init\_\_.py

│   ├── device\_repo.py           # 设备数据CURD、状态管理、Token校验

│   ├── parent\_repo.py           # 家长账号、设备绑定数据操作

│   ├── chat\_repo.py             # 对话记录增删改查、软删除、冷热数据

│   ├── llm\_repo.py              # 大模型调用记录、Token计费数据存储

│   ├── risk\_repo.py             # 风控日志、异常访问记录存储

│   └── cache\_repo.py            # Redis业务缓存、限流计数、会话缓存操作

│

├── service/                     # 业务服务层（核心业务、隐私合规、规则逻辑）

│   ├── \_\_init\_\_.py

│   ├── chat\_service.py          # 对话上传、历史查询、软删除、数据导出

│   ├── llm\_service.py           # 大模型调用、故障降级、Token计费、隐私剥离

│   ├── parent\_service.py        # 家长管控、设备绑定、隐私配置、账号注销

│   ├── admin\_service.py         # 运维审计、设备拉黑、风控统计、数据备份

│   └── schedule\_service.py      # 合规定时任务、过期数据清理、缓存回收

│

├── handler/                     # 接口路由层（请求收口、参数校验、权限挂载）

│   ├── \_\_init\_\_.py

│   ├── chat\_handler.py

│   ├── llm\_handler.py

│   ├── parent\_handler.py

│   ├── admin\_handler.py

│   └── health\_handler.py         # 服务健康检测、监控告警接口

│

├── main.py                      # 项目入口、中间件注册、路由聚合、定时任务启动

├── requirements.txt

├── .env.dev                     # 开发环境变量

├── .env.prod                    # 生产环境变量

└── docker-compose.yml

