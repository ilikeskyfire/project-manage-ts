# DevHub 研发项目管理

## 项目介绍

一个面向**通用软件开发团队**的研发项目管理系统，界面与交互参考游戏项目管理系统截图重建。
采用**前后端分离**架构：React 前端 + Express API 服务，数据落 SQLite（Prisma 管理）。无真实登录（多用户模拟切换），右上角展示当前用户头像、身份切换与消息通知；项目内支持角色权限（管理员/开发/测试/产品），后端鉴权、无权限返回 403。

> 实现细节分三篇子文档：[frontend/agent.md](frontend/agent.md)（页面规格、数据层、最终效果）、[backend/agent.md](backend/agent.md)（数据库、API 规格、业务规则）、[test/agent.md](test/agent.md)（TDD 流程、测试用例与黄金数据、每功能自测 checklist）。本文只保留总览、范围与跨端约定。

### 产品形态
- 全局工作台：项目统计、新建项目、导入备份、我的项目卡片列表。
- 项目工作区：左侧固定项目导航 + 右侧页面内容，页面之间用前端路由切换。
- 模拟用户：`GET /api/me` 返回数据库中的唯一用户，右上角显示头像（本地渐变 + 首字，无外链）、昵称、角色和下拉菜单（个人资料 / 重置演示数据 / 退出登录，仅前端提示）。
- 数据全部通过 REST API 读写并持久化在 SQLite；前端 localStorage 只保存界面偏好（侧栏折叠、上次访问项目），不存业务数据。
- 提供“重置演示数据”接口，恢复种子数据。

### 功能范围（严格按截图，不额外扩展）
1. **工作台 `/`**：今日/整体统计（X 个项目、X 个待办任务、X 条文档）、新建项目、导入备份（上传导出的 JSON）、我的项目卡片（封面、Logo、名称、一句话定位、类型标签、简介、进度条、待办数、最近活跃时间）。
2. **新建项目弹窗**：项目名称、Logo 选择（图标预设 / 上传 / 不使用）、封面（渐变预设 / 上传）、项目类型多选、技术栈多选、目标平台多选、一句话定位；左侧实时预览卡片。
3. **项目概览 `/p/:id/overview`**：当前阶段与阶段目标问题、项目进度环（剩余天数 / 已完成项）、四张统计卡（未完成任务、本周完成、未解决 Bug、本周工时）、进行中任务、待处理 Bug、最新更新、7 天内到期、最新开发日志；支持“数据统计”视图切换。
4. **任务看板 `/p/:id/tasks`**：按状态分列（待办 / 进行中 / 待测试 / 已完成，可新增自定义状态列）、任务搜索、按标签筛选（前端 / 后端 / 设计 / 测试 / 数据 / 运维）、任务卡片（标题、截止日期、标签、子任务进度）、列内新增任务、拖拽或菜单切换状态、创建/编辑/删除任务（子任务、优先级、截止日期）。
5. **路线图 `/p/:id/roadmap`**：顶部阶段时间轴、阶段卡片（名称、起止日期、阶段目标问题、功能/内容清单勾选）、新增阶段与清单项、里程碑区（名称、日期、状态/剩余天数、完成度、新增里程碑）。
6. **日历 `/p/:id/calendar`**：月视图、上/下月切换、回到今天、任务截止日与里程碑自动落到对应日期、右侧当日日程面板、新建日程（日程即带日期的任务）。
7. **工时 `/p/:id/time`**：本周合计与按天柱状图、计时器（开始/暂停/结束、关联任务，停止时写入一条记录）、补记一条（日期、小时、做了什么）、时间分布与记录列表。
8. **文档 `/p/:id/docs`**：文档列表 + 搜索、新建文档、Markdown 编辑与预览切换、自动保存、最后编辑时间。
9. **Bug 追踪 `/p/:id/bugs`**：状态筛选（全部 / 致命 / 严重 / 一般 / 轻微）、统计卡、Bug 搜索、记录 Bug（标题、描述、复现步骤、版本号、严重度、状态）、状态切换、CSV 导出、删除确认。
10. **开发日志 `/p/:id/devlogs`**：日志列表 + 搜索、新建日志、标题、日期、演示/验收链接、封面图、Markdown 正文、自动保存、关联任务或文档。
11. **AI 助手**：右侧抽屉，项目数据上下文 + 快捷指令，后端代理调用 DeepSeek（可选，需配置 DEEPSEEK_API_KEY）。
12. **全局**：侧栏项目卡片与切换、侧栏搜索（Ctrl/Cmd + K 唤起，跨任务/文档/Bug/日志查询）、浅色米白主题、响应式适配 1024–1920px。

### 明确不做
- 真实注册/登录、JWT、多人实时协作。
- 截图之外的模块（游戏专属的设定集/角色/地点/阵营/载具/物品/任务线/场景对白/关系图/地图设计）一律不实现。
- 第三方集成、消息推送、支付、云存储（图片落本地磁盘）。
- 除 SQLite 外的数据库、微服务拆分、Docker 部署脚本。

## 常用指令

根目录使用 npm workspaces 管理 `frontend`、`backend` 两个包。

```bash
npm install                 # 安装全部 workspace 依赖
npm run dev                 # 并行启动前后端（concurrently）
npm run dev:frontend        # 仅启动前端 Vite（5173）
npm run dev:backend         # 仅启动后端 tsx watch（4001）

npm run build               # 类型检查 + 构建前端 + 后端产物
npm run typecheck           # 三个包分别 tsc --noEmit
npm run lint                # ESLint 检查
npm run format              # Prettier 格式化

npm run db:migrate          # prisma migrate dev（改 schema 后）
npm run db:generate         # prisma generate
npm run db:seed             # 写入演示数据（相对今天生成日期）
npm run db:reset            # prisma migrate reset --force 并重新 seed
npm run db:studio           # 打开 Prisma Studio 查看 SQLite
```

交付前必须依次通过：`npm run typecheck`、`npm run lint`、`npm run build`。

## 技术架构

### 技术选型
| 层 | 方案 |
| --- | --- |
| 前端框架 | React 19 + TypeScript |
| 前端构建 | Vite（`server.proxy` 将 `/api`、`/uploads` 转发到 4001） |
| 样式 | Tailwind CSS 4（`@tailwindcss/vite`，设计令牌写在 `@theme`） |
| 路由 | react-router-dom 7（`createBrowserRouter`） |
| 服务端状态 | @tanstack/react-query + 统一 fetch 封装 |
| 图标 / 日期 / Markdown | lucide-react / dayjs（中文 locale）/ react-markdown + remark-gfm |
| 后端框架 | Node.js + Express 5 + TypeScript（开发 tsx watch，生产 tsup 打包） |
| ORM / 数据库 | Prisma + SQLite（`backend/prisma/dev.db`） |
| 校验 | zod（后端定义 schema，前端类型同步镜像） |
| 文件上传 | multer，落盘 `backend/uploads/`，静态路由 `/uploads` |
| 质量 | ESLint + Prettier + tsc |

### 仓库结构
```
.
├── agent.md
├── package.json                 # workspaces + 统一脚本（concurrently 启动）
├── frontend/                    # 前端应用，详见 frontend/agent.md
│   ├── vite.config.ts           # react + tailwind 插件、/api 与 /uploads 代理
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx              # QueryClientProvider + RouterProvider
│       ├── router.tsx
│       ├── styles/index.css     # @import "tailwindcss" + @theme 令牌
│       ├── api/                 # client.ts（fetch 封装）、projects.ts、tasks.ts、docs.ts …
│       ├── hooks/               # useProjects、useTasks 等 React Query hooks
│       ├── lib/                 # cn.ts、date.ts、avatar.ts
│       ├── components/
│       │   ├── layout/          # AppShell、ProjectSidebar、TopBar、UserMenu
│       │   ├── ui/              # Button、Card、Modal、Tag、Input、Progress、EmptyState、Toast、ConfirmDialog
│       │   └── feature/         # TaskCard、KanbanColumn、BugRow、PhaseCard、MilestoneCard、TimerCard、MarkdownEditor、AiAssistant、CoverPicker
│       └── pages/
│           ├── Workspace.tsx
│           └── project/         # Overview、Tasks、Roadmap、Calendar、Time、Docs、Bugs、Devlogs
├── backend/                     # API 服务，详见 backend/agent.md
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── uploads/                 # 上传的 Logo / 封面（git 忽略）
│   ├── .env                     # DATABASE_URL="file:./dev.db"、PORT=4001
│   └── src/
│       ├── index.ts             # 启动监听、静态托管
│       ├── app.ts               # express 实例、中间件、路由挂载
│       ├── prisma.ts            # PrismaClient 单例
│       ├── middleware/          # errorHandler、validate(schema)、notFound
│       ├── routes/              # me、projects、statuses、tasks、phases、milestones、docs、devlogs、bugs、time、search、export、uploads
│       ├── services/            # 业务逻辑、DTO 转换、事务
│       └── lib/                 # json 编解码、id、日期
└── test/                        # 测试规范与共享数据，详见 test/agent.md
    ├── agent.md                 # TDD 流程、用例清单、自测 checklist
    ├── fixtures/                # 黄金测试数据（前后端共用，日期锚点 2026-11-26）
    ├── e2e/                     # Playwright 端到端测试
    └── cases/                   # 用例清单落地（按功能拆分）
```

### 路由表（前端）
```
/                         工作台（项目列表）
/p/:projectId/overview    概览
/p/:projectId/tasks       任务看板
/p/:projectId/roadmap     路线图
/p/:projectId/calendar    日历
/p/:projectId/time        工时
/p/:projectId/docs        文档
/p/:projectId/bugs        Bug 追踪
/p/:projectId/devlogs     开发日志
```
未知路由重定向到 `/`；项目 id 不存在时显示空状态并提供返回工作台入口。

### API 约定
- 前缀 `/api`，JSON 通信，字段 camelCase，时间 ISO 8601。
- 成功：创建返回 `201` + 资源；删除返回 `204`；列表返回 `{ items: T[] }`；聚合看板数据返回对象。
- 失败统一：`{ error: { code, message, details? } }`，code 取 `VALIDATION_ERROR`(400) / `NOT_FOUND`(404) / `CONFLICT`(409) / `INTERNAL`(500)。
- 所有入参经 zod 校验，校验失败返回 400 与字段级 `details`；服务层不信任前端传入的 id 与归属关系。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/me` | 返回唯一模拟用户 |
| GET / POST | `/api/projects` | 项目列表（含统计摘要）/ 新建项目 |
| GET / PATCH / DELETE | `/api/projects/:id` | 项目详情 / 更新 / 级联删除 |
| GET | `/api/projects/:id/overview` | 概览聚合：阶段、进度、四张统计卡、进行中任务、待处理 Bug、最新更新、7 天内到期、最新日志 |
| GET / POST | `/api/projects/:id/task-statuses` | 状态列列表 / 新增状态列 |
| PATCH / DELETE | `/api/task-statuses/:id` | 重命名、排序、删除（删除时任务迁移到待办） |
| GET / POST | `/api/projects/:id/tasks` | 列表（支持 `statusId`、`label`、`q`）/ 新建任务 |
| GET / PATCH / DELETE | `/api/tasks/:id` | 详情 / 更新（含子任务全量提交、状态变更）/ 删除 |
| GET / POST | `/api/projects/:id/phases` | 阶段列表 / 新增阶段 |
| PATCH / DELETE | `/api/phases/:id` | 更新阶段与清单项 / 删除阶段 |
| GET / POST | `/api/projects/:id/milestones` | 里程碑列表 / 新增 |
| PATCH / DELETE | `/api/milestones/:id` | 更新 / 删除 |
| GET / POST | `/api/projects/:id/docs` | 文档列表（`q`）/ 新建 |
| GET / PATCH / DELETE | `/api/docs/:id` | 文档详情 / 自动保存 / 删除 |
| GET / POST | `/api/projects/:id/devlogs` | 日志列表（`q`）/ 新建 |
| GET / PATCH / DELETE | `/api/devlogs/:id` | 日志详情 / 自动保存 / 删除 |
| GET / POST | `/api/projects/:id/bugs` | 列表（`severity`、`status`、`q`）/ 记录 Bug |
| PATCH / DELETE | `/api/bugs/:id` | 更新状态或内容 / 删除 |
| GET | `/api/projects/:id/bugs/export.csv` | 导出 Bug CSV |
| GET / POST | `/api/projects/:id/time-entries` | 按 `from`/`to` 查询 / 补记 |
| DELETE | `/api/time-entries/:id` | 删除记录 |
| GET | `/api/projects/:id/search?q=` | 跨任务/文档/Bug/日志搜索，返回分组结果 |
| GET | `/api/projects/:id/export` | 导出项目 JSON 备份 |
| POST | `/api/projects/import` | 导入 JSON 备份，生成新项目 |
| POST | `/api/uploads` | 图片上传（png/jpg/webp，≤2MB），返回 `{ url }` |
| POST | `/api/dev/reset` | 重置演示数据（仅开发环境） |

### 数据库（Prisma / SQLite）
模型：`User`、`Project`、`TaskStatus`、`Task`、`SubTask`、`Phase`、`PhaseItem`、`Milestone`、`Doc`、`DevLog`、`Bug`、`TimeEntry`、`Activity`。

关键规则：
- SQLite 不支持 Prisma enum 与标量数组：状态、优先级、严重度用 `String` 存，取值范围由 backend 的 zod schema 约束；项目类型/技术栈/平台、任务标签、日志关联 id 用 **JSON 文本（TEXT）** 存储，服务层统一 `encode/decode`。
- 关系：`Project` 1–n 其余实体，全部 `onDelete: Cascade`；`SubTask`/`PhaseItem` 随父实体删除；`TimeEntry.taskId` 可为空（`onDelete: SetNull`），`TaskStatus` 删除前在事务内把任务迁到默认状态。
- 索引：`(projectId, statusId)`、`(projectId, dueDate)`、`(projectId, createdAt)`、`(projectId, date)`。
- 迁移：改 schema 必须新增 migration，不允许手改 `dev.db`；`db:reset` 会重建库并 seed。
- seed：一个模拟用户 + 2 个项目（含阶段、里程碑、状态列、任务、Bug、文档、开发日志、近两周工时），所有日期以“今天”为基准相对生成，保证日历与“7 天内到期”始终有内容。

### 开发与部署形态
- 开发：`frontend` 5173，`backend` 4001，Vite 代理 `/api` 与 `/uploads`；后端 CORS 仅允许 `http://localhost:5173`。
- 生产：`npm run build` 生成 `frontend/dist`，Express 静态托管该目录并做 SPA fallback（非 `/api` 路径回 `index.html`）。

## 工程基线（非功能性要求）

生成任何代码时必须遵守：

- **配置**：环境相关值（端口、地址、路径、超时、开关、密钥）一律从配置/环境变量读取，禁止硬编码；提供脱敏的 `.env.example`；启动时校验必需配置，缺失立即失败并给出明确提示。
- **安全**：所有外部输入在系统边界处校验（类型、长度、格式、白名单）；文件路径限制在允许根目录内并防路径穿越；外部命令用参数数组，禁止字符串拼接；上传限制类型与大小；密钥不写入日志、响应体或前端代码。
- **数据**：多步写操作使用事务；唯一性用数据库约束兜底，业务层再做幂等处理；数据库迁移只增不改，变更前说明回滚/备份方案；时间统一以 ISO 存储，展示与周统计按 `Asia/Shanghai` 本地时区（日历/工时的「本周」「今天」语义依赖本地时区）。
- **错误**：区分「用户可见错误」与「内部异常」；对外返回统一错误结构并带可定位的错误码；内部异常记录完整上下文（不含敏感信息）；不吞异常、不空 catch。
- **依赖**：不擅自引入新依赖，确需引入先说明理由与替代方案；锁定版本并提交 lockfile。
- **交付**：改动前先读相关代码；只做被要求的改动，不做顺带重构；给出验证方式（命令、预期输出），关键逻辑补测试。

## 开发流程

### 功能实现前（先对方案）

> 每次功能实现前必须先走这一步，得到确认后再开始写代码。

在动手前，用不超过 15 行回答，确认后再实现；信息不足时先提出不超过 3 个关键问题：

1. 核心目标与非目标（明确不做什么）。
2. 涉及的模块与数据流（从入口到落库/响应）。
3. 关键取舍：至少 2 个可选方案、各自代价、推荐哪个及理由。
4. 边界与失败场景：空值、并发、超时、重复提交、权限、数据量上限，各自如何处理。
5. 验收标准：可观察、可验证的 3 条（含具体命令或操作路径）。

### 提交前自检（Code Review）

以资深审查者身份审查本次改动，按严重程度排序输出，每条给「文件:行 + 问题 + 后果 + 修改建议」，没有问题的维度写「通过」，不编造问题。审查维度：

1. 正确性：逻辑漏洞、边界条件、空值/异常分支、并发与重复执行。
2. 安全：注入、路径穿越、越权、敏感信息泄露、输入未校验。
3. 数据：事务完整性、约束缺失、迁移可回滚性、备份影响。
4. 可靠性：超时、重试、失败回滚、资源释放（连接/文件句柄/子进程）。
5. 可维护性：命名、重复代码、职责越界、过度设计。
6. 可观测性：日志是否够定位问题、错误码是否可区分、健康检查是否真实。
7. 一致性：是否符合项目既有分层与约定。

最后给出「是否可以合并」结论，以及必须修改项（阻塞）与建议项（非阻塞）。

### 上线前审计

对项目做上线前检查，逐项给「状态：通过 / 风险 / 缺失 + 证据（文件或命令）」，不笼统评价。检查项：

- 配置：是否还有硬编码；环境变量是否齐全并有示例文件。
- 安全：输入校验覆盖、鉴权边界、密钥存放、上传限制、CORS/安全头。
- 数据：迁移是否可回放、有无备份方案、事务覆盖、唯一约束。
- 稳定性：优雅退出、进程异常兜底、长任务超时与中断、资源清理。
- 可观测：日志内容与轮转、错误码体系、健康检查是否探活依赖。
- 依赖与构建：lockfile、运行时版本锁定、生产构建与开发启动是否分离。
- 交付：测试覆盖关键路径、README 可复现启动、CI 是否有 lint/类型检查/测试。

输出「必须修复（会导致事故）」和「建议优化」两个列表。

## 开发规范

### 语言与命名
- 界面文案全部中文；代码标识符、类型、文件名使用英文。
- 组件文件 PascalCase，工具函数 camelCase，hooks 以 `use` 开头，API 路由文件用复数资源名。
- 每个页面一个文件，页面只做编排；可复用卡片/行/面板抽到 `components/feature`。
- 跨端共享的取值（标签、状态、严重度）由 `frontend/src/lib/constants.ts` 与 backend 的 zod 常量保持一致，禁止两边各写一套。

### 样式规范
- 只使用 Tailwind 工具类 + `@theme` 令牌，禁止大段内联 `style`。
- 主题令牌（与截图一致）：
  - 背景 `#FAF7F3`，卡片 `#FFFFFF`，边框 `#EAE4DA`
  - 主色 `#E4552B`（悬停加深），文字主 `#2B2724`、次 `#7A736B`、弱 `#A9A29A`
  - 圆角：卡片 14px、控件 10px、标签 999px；阴影极轻，主要靠 1px 边框分层
- 侧栏固定 260px，顶栏 64px；内容区最大宽度 1280px 居中，页面内边距 32px。
- 标题层级：页面标题 26px/600，卡片标题 14px/600，正文 13–14px，辅助文字 12px。
- 每个页面必须有加载骨架、空状态和操作反馈（Toast）；危险操作走 ConfirmDialog。

### 前端数据流
- 组件内禁止直接 `fetch`；统一 `frontend/src/api/*` + React Query hooks，类型见 `frontend/src/types/api.ts`（backend 契约的镜像）。
- 查询键约定：`['projects']`、`['project', id]`、`['tasks', projectId, filters]` 等；写操作成功后 `invalidateQueries` 相关键，概览统计必须一并失效。
- 仅任务拖拽允许乐观更新，失败回滚并 Toast 提示。
- 表单校验与后端保持一致：字段规则以后端 zod schema 为准，前端在 `lib` 中实现同名校验函数，提交错误按字段就地展示。
- 图片先 `POST /api/uploads` 拿 URL 再提交表单；不使用 dataURL 入库。

### 后端规范
- 分层：`routes` 只做参数解析与响应，业务与事务在 `services`，DTO 显式组装，禁止直接返回 Prisma 实体。
- 统一错误出口：同步异常用 `asyncHandler` 包装后交给 `errorHandler`，禁止在路由里手写重复 try/catch 响应。
- 写操作使用 `prisma.$transaction` 保证一致性；删除项目等破坏性操作先确认归属。
- 请求体限制 6MB，上传限制 2MB 且校验 MIME；文件名使用 uuid，禁止使用用户原始文件名。
- 日志只输出请求方法、路径、状态码与耗时，不打印完整请求体。
- 无鉴权是明确约束：所有接口只服务本地演示环境，禁止暴露到公网。

### 代码质量
- 严格 TypeScript：禁止 `any`，联合类型代替魔术字符串，props 显式声明接口。
- 日期统一 ISO 字符串传输，展示层用 dayjs 格式化；禁止到处 `new Date()` 做业务计算。
- 列表渲染使用稳定 id 作为 key；筛选与聚合逻辑抽成纯函数放在 `lib`/`services`。
- 不引入 UI 组件库和全局状态库（React Query 只负责服务端状态）；不添加未使用的依赖。

### 实现顺序（里程碑）
1. **M1 工程与数据层**：workspaces 脚手架、Tailwind 主题、Prisma schema + 首次 migrate + seed、Express 基础（错误处理、zod 校验、`/api/me`）、前端外壳与模拟用户、API 客户端与 React Query。
2. **M2 工作台 + 新建项目**：项目列表与统计、新建项目弹窗（含预览与图片上传）、导入/导出备份、项目切换。
3. **M3 概览 + 任务看板**：概览聚合接口与页面、任务 CRUD、状态列管理、筛选搜索、拖拽。
4. **M4 路线图 + 日历**：阶段与清单、里程碑、时间轴、月历与当日日程。
5. **M5 工时 + 文档**：计时器、补记、周统计；Markdown 自动保存与预览。
6. **M6 Bug 追踪 + 开发日志 + AI 助手**：筛选统计、CSV 导出、日志编辑与封面、AI 抽屉。
7. **M7 收尾**：空状态、Toast、确认框、响应式、重置演示数据，跑通 typecheck / lint / build。

### 验收标准
- 一条 `npm run dev` 同时起前后端；9 个前端路由可直接访问与刷新，刷新后数据不丢。
- 数据全部落在 SQLite，重启服务后仍在；清空 localStorage 不影响业务数据。
- 项目创建、任务拖拽、Bug 状态变更、文档自动保存等写操作后，列表与概览统计同步更新。
- 上传的 Logo/封面可正常显示，文件实际落在 `backend/uploads`。
- 界面在 1280×800 与 1920×1080 下无横向滚动、无遮挡；侧栏与顶栏不随内容滚动。
- 右上角模拟用户始终可见，下拉菜单可打开关闭。
- 所有截图中出现的模块与字段均有对应实现，无截图外功能。
