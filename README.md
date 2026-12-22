# 个人工作台 · Production Edition

基于 AppFlowy 产品形态定制的**生产级全栈个人工作台**，面向运维岗位。相较于轻量版，本版本采用真正的工程化架构：Vue3 前端 + SQLite 数据库 + Express 分层后端 + JWT 鉴权 + 自动化测试 + Docker 部署。

## 技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 前端 | Vue 3 + Vite + Pinia + Vue Router + Axios | 组件化 SPA，AppFlowy 风格 UI |
| 后端 | Node.js 22 + Express 4 | 分层架构：config / db / dao / service / controller / routes / middleware |
| 数据库 | SQLite（Node 内置 `node:sqlite`） | 零原生编译依赖，WAL 模式，外键级联，索引优化 |
| 鉴权 | JWT（HMAC-SHA256，内置实现） | scrypt 加盐密码哈希，用户数据隔离 |
| 提醒 | 内置定时引擎 | 17:30 收尾 + 周期任务，飞书群机器人推送（支持加签） |
| 测试 | Node 内置 `node:test` | DAO / 鉴权 / 周期规则单元测试 |
| 部署 | Docker 多阶段构建 + docker-compose | 前端编译与后端运行分离 |

## 功能（5 项需求全覆盖）

| 模块 | 功能 |
|---|---|
| ☑ 每日清单 | 四列看板（待办/进行中/待验证/已完成）、拖拽改状态、勾选完成、优先级/分类、17:30 收尾提醒 |
| 🔁 周期任务 | 每月 / 每半月(14天) / 每周 / 每天规则，到期飞书提醒，防重复触发 |
| 🧩 工作痛点库 | 痛点 → 多条解决方案 → 落地情况树形沉淀，标记"当前采用"方案 |
| 📚 学习计划 | 四列看板（想学/学习中/已掌握/搁置）、进度条、资料链接、目标日期、笔记 |
| 🧠 运维知识库 | 条目沉淀、全文搜索、一键导出 Markdown 训练语料（接 MaxKB → 飞书智能体） |

## 快速开始

### 方式一：本地运行（需 Node.js 22.5+）

```bash
# 1. 安装后端依赖
cd server && npm install

# 2. 构建前端
cd ../web && npm install && npm run build

# 3. 启动服务（在 server 目录）
cd ../server && npm start
```

浏览器打开 **http://localhost:3000**，默认账号 `admin` / `admin123`。

开发模式（前端热更新）：
```bash
# 终端1：后端
cd server && npm run dev
# 终端2：前端（代理 /api 到 3000）
cd web && npm run dev
```

### 方式二：Docker 部署（推荐用于服务器）

```bash
# 构建并启动
docker compose up -d --build

# 查看日志
docker compose logs -f
```

访问 `http://服务器IP:3000`。生产环境务必设置环境变量：

```bash
export JWT_SECRET="your-random-secret"
export ADMIN_PASSWORD="your-strong-password"
docker compose up -d --build
```

## 配置

后端环境变量（见 `server/src/config/index.js`）：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | 3000 | 服务端口 |
| `DB_PATH` | ./data/workbench.db | SQLite 数据库路径 |
| `JWT_SECRET` | dev-secret-change-me... | JWT 签名密钥（生产必改） |
| `ADMIN_USER` | admin | 初始管理员账号 |
| `ADMIN_PASSWORD` | admin123 | 初始密码（登录后请改） |
| `STATIC_DIR` | (自动) | 前端构建产物目录 |
| `CORS_ORIGIN` | * | 跨域来源 |

飞书 webhook、提醒时间等在运行后于页面「设置」里配置，详见 [docs/飞书接入指南.md](docs/飞书接入指南.md)。

## 测试

```bash
cd server && npm test
```

当前 12 个测试用例：密码哈希/JWT 签名校验/JSON 解析、DAO CRUD/用户隔离/外键级联、周期规则（月/半月/周/日）。

## 项目结构

```
appflowy-workbench-pro/
├── server/
│   ├── src/
│   │   ├── config/       # 配置
│   │   ├── db/           # SQLite 建表迁移
│   │   ├── dao/          # 数据访问层（参数化查询）
│   │   ├── service/      # 业务逻辑层（含 reminder 引擎）
│   │   ├── controller/   # 请求处理层
│   │   ├── routes/       # 路由
│   │   ├── middleware/   # 鉴权 + 错误处理
│   │   └── utils/        # 密码/JWT/飞书
│   ├── tests/            # 单元测试
│   └── package.json
├── web/
│   └── src/
│       ├── views/        # 6 个页面（5 模块 + 设置 + 登录）
│       ├── components/   # Modal 等
│       ├── stores/       # Pinia 状态
│       ├── api/          # Axios 封装 + JWT 拦截
│       └── router/       # 路由 + 守卫
├── docs/飞书接入指南.md
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## 安全设计

- 所有 SQL 参数化查询，防注入；WHERE 条件下推到 SQL，无全表捞取后应用层过滤
- 用户输入在前端渲染时 Vue 自动转义，防 XSS
- scrypt 加盐密码哈希 + 恒定时间比较
- JWT 鉴权，用户数据按 user_id 隔离，跨用户访问返回 404
- 请求体 2MB 上限
- 生产部署请务必修改 `JWT_SECRET` 和默认密码

## 与轻量版的关系

本仓库是 `appflowy-workbench`（轻量版）的生产级重构。轻量版为单文件零依赖原型，本版本为分层架构 + 数据库 + 鉴权 + 测试 + Docker。数据不兼容，需通过页面导出/导入迁移。
