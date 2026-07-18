AiToysApi/
├── config/                      # 仅存放YAML配置文件（纯配置、无代码）
│   ├── dev.yml                  # 开发环境配置
│   └── prod.yml                 # 生产商用配置
│
├── manage/                      # 工程管理核心层（全局管理器、配置加载、底层连接）
│   ├── __init__.py
│   ├── config/                  # 配置解析管理（加载yml、环境适配）
│   │   ├── __init__.py
│   │   └── config_loader.py     # 全局配置加载器、参数解析、环境切换
│   └── database/                # 底层连接管理器（全局单例连接）
│       ├── __init__.py
│       ├── pg_manager.py        # PostgreSQL连接池、会话管理、RLS上下文
│       └── redis_manager.py     # Redis全局客户端、多DB隔离、连接管理
│
│                                # 软链接/等效目录，保证导入统一性
│
├── utils/                       # 通用工具层（无状态、纯静态工具、全局复用）
│   ├── __init__.py
│   ├── crypto.py                # AES加解密、数据脱敏
│   ├── logger.py                # 结构化日志、日志脱敏、日志切割
│   ├── response.py              # 全局统一返回体、错误码封装
│   ├── page_util.py             # 通用分页工具
│   ├── llm_util.py              # 大模型隐私剥离、通用调用工具
│   └── scheduler_util.py        # 定时任务基础工具
│
├── middleware/                  # 网关中间件层（全局前置拦截、安全底线）
│   ├── __init__.py
│   ├── auth_middle.py           # 双体系鉴权、设备/家长身份校验
│   ├── limit_middle.py          # 分级限流、防刷、成本管控
│   ├── risk_middle.py           # 敏感词风控、越权二次校验、设备合法性校验
│   ├── crypto_middle.py         # 请求报文加解密、传输脱敏
│   └── log_middle.py            # 全链路请求日志、审计日志
│
├── model/                       # 数据模型根目录
│   ├── __init__.py
│   ├── entity/                  # 数据库ORM实体层
│   │   ├── __init__.py      
│   │   └──        
│   └── payload/                 # 接口入参出参模型层
│       ├── __init__.py   
│       └──     
│
├── repository/                        # 数据仓储层（按业务模块拆分，纯数据操作）
│   ├── __init__.py 
│   └── 
│
├── service/                     # 业务服务层（核心业务、隐私合规、规则逻辑）
│   ├── __init__.py
│   └── 
│
├── handler/                     # 接口路由层（请求收口、参数校验、权限挂载）
│   ├── __init__.py
│   └──       
│
├── main.py                      # 项目入口、中间件注册、路由聚合、定时任务启动
├── requirements.txt
├── .env.dev                     # 开发环境变量
└── .env.prod                    # 生产环境变量