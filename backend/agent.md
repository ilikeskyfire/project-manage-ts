# DevHub 后端（backend）

API、数据库、测试与验收的唯一说明文档。项目总览见根目录 [agent.md](../agent.md)，页面交互与前端测试见 [frontend/agent.md](../frontend/agent.md)。

## 1. 职责与边界
- 提供 `/api` REST 接口，负责校验、业务规则、持久化、上传与导出。
- 数据库使用 SQLite（Prisma 管理），先用本地文件库，后续可切 PostgreSQL。
- 无鉴权：`GET /api/me` 返回库中唯一用户，其余接口不做身份校验；仅限本地演示，禁止公网暴露。
- 不承担界面渲染逻辑（生产环境仅托管前端构建产物）。
- 所有字段与统计口径以本文档为准，前端类型需与之同步。

## 2. 技术栈
| 能力 | 方案 |
| --- | --- |
| 运行时 | Node.js 20+ + TypeScript（strict） |
| 框架 | Express 5 |
| 开发运行 | tsx watch |
| 生产构建 | tsup（打包到 `dist`），`node dist/index.js` |
| ORM / 数据库 | Prisma 6 + SQLite |
| 校验 | zod（每个资源一个 schema，`strict()`） |
| 上传 | multer（磁盘存储，限制 2MB） |
| 环境变量 | dotenv |
| 测试 | Vitest + supertest（独立测试库） |
| 其它 | cors、dayjs（周/月计算） |

## 3. 目录结构
```
backend/
├── agent.md
├── package.json
├── tsconfig.json
├── .env                  # 不入库
├── .env.example
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   ├── seed.ts           # 演示数据（日期相对今天）
│   ├── dev.db            # 开发库（git 忽略）
│   ├── test.db           # 单测库（git 忽略）
│   └── e2e.db            # 前端 E2E 库（git 忽略）
├── uploads/              # 上传文件（git 忽略，启动时确保存在）
└── src/
    ├── index.ts          # 启动监听、静态托管、WAL
    ├── app.ts            # express 实例与路由挂载（供 supertest 直接引入）
    ├── prisma.ts         # PrismaClient 单例
    ├── env.ts            # 读取并校验环境变量
    ├── middleware/
    │   ├── validate.ts   # zod 校验 body/query/params
    │   ├── errorHandler.ts
    │   ├── notFound.ts
    │   └── asyncHandler.ts
    ├── routes/
    │   ├── me.ts  projects.ts  statuses.ts  tasks.ts
    │   ├── phases.ts  milestones.ts  docs.ts  devlogs.ts
    │   ├── bugs.ts  time.ts  search.ts  exportImport.ts  uploads.ts  dev.ts
    ├── services/
    │   ├── project.service.ts  task.service.ts  phase.service.ts
    │   ├── doc.service.ts  devlog.service.ts  bug.service.ts
    │   ├── time.service.ts  overview.service.ts  search.service.ts
    │   └── backup.service.ts  activity.service.ts
    ├── schemas/          # 与路由一一对应的 zod schema + DTO 类型
    └── lib/
        ├── json.ts       # 多值字段 encode/decode
        ├── date.ts       # 本周边界、剩余天数
        ├── csv.ts        # CSV 生成（UTF-8 BOM）
        └── id.ts
```

## 4. 环境变量与命令
`.env.example`：
```
PORT=4001
DATABASE_URL="file:./dev.db"
NODE_ENV=development
TZ=Asia/Shanghai
```
`env.ts` 在启动时校验：缺少 `DATABASE_URL` 直接退出并打印中文提示；`NODE_ENV=production` 时关闭 `/api/dev/reset`。

```bash
npm run dev -w backend          # tsx watch，4001
npm run build -w backend        # tsup → dist/
npm run start -w backend        # node dist/index.js
npm run typecheck -w backend
npm run db:migrate              # prisma migrate dev
npm run db:seed
npm run db:reset                # migrate reset --force + seed
npm run db:studio
npm run test -w backend         # Vitest 单次
npm run test:watch -w backend
```

## 5. 数据库设计（Prisma / SQLite）

### 5.1 模型
**User**：`id`、`name`、`role`、`email`、`avatarColor`、`createdAt`。仅 seed 一条，不提供新增接口。

**Project**：`id`、`name`、`tagline`、`description`、`logo String?`（预设 key 或 `/uploads/..` URL）、`cover String`（预设 key 或 URL）、`types String`、`stacks String`、`platforms String`（三者存 JSON 数组文本）、`createdAt`、`updatedAt`。

**TaskStatus**：`id`、`projectId`、`name`、`color`、`order Int`、`isDone Boolean`。默认四列：待办(false,0)、进行中(false,1)、待测试(false,2)、已完成(true,3)。同一项目内 `name` 唯一。

**Task**：`id`、`projectId`、`statusId`、`title`、`description`、`priority String`（low/medium/high）、`labels String`（JSON 数组）、`dueDate DateTime?`、`completedAt DateTime?`、`createdAt`、`updatedAt`。

**SubTask**：`id`、`taskId`、`title`、`done Boolean`、`order Int`。随任务全量更新（先删后建），随任务级联删除。

**Phase**：`id`、`projectId`、`name`、`goalQuestion`、`startDate`、`endDate`、`order Int`。

**PhaseItem**：`id`、`phaseId`、`title`、`done Boolean`、`order Int`。随阶段全量更新。

**Milestone**：`id`、`projectId`、`title`、`date`、`doneAt DateTime?`、`doneCount Int?`、`totalCount Int?`、`order Int`。状态由前端按 `doneAt` 与日期推导，不入库冗余。

**Doc**：`id`、`projectId`、`title`、`content`、`createdAt`、`updatedAt`。

**DevLog**：`id`、`projectId`、`title`、`date`、`link`、`cover String?`、`content`、`relatedIds String`（JSON 数组）、`createdAt`、`updatedAt`。

**Bug**：`id`、`projectId`、`title`、`description`、`version`、`severity String`（critical/major/normal/minor）、`status String`（open/resolved）、`createdAt`、`resolvedAt DateTime?`。

**TimeEntry**：`id`、`projectId`、`taskId String?`、`date`、`hours Float`、`note`、`createdAt`。

**Activity**：`id`、`projectId`、`type String`（task/doc/bug/devlog）、`title`、`at`。在任务/Bug/文档/日志的创建与关键变更时写入，用于概览“最新更新”。

### 5.2 关系与索引
- `Project` 1–n：`TaskStatus`、`Task`、`Phase`、`Milestone`、`Doc`、`DevLog`、`Bug`、`TimeEntry`、`Activity`，均 `onDelete: Cascade`。
- `TaskStatus 1–n Task`：`onDelete: Restrict`（服务层先迁移再删）。
- `Task 1–n SubTask`、`Phase 1–n PhaseItem`：`onDelete: Cascade`。
- `Task 1–n TimeEntry`：`onDelete: SetNull`。
- 索引：`Task(projectId, statusId)`、`Task(projectId, dueDate)`、`TimeEntry(projectId, date)`、`Bug(projectId, status)`、`Activity(projectId, at)`、`Doc(projectId, updatedAt)`。

### 5.3 SQLite 约束
- 不支持 Prisma `enum` 与标量数组：枚举类字段用 `String`，取值由 zod 联合类型限制；数组用 JSON 文本，由 `lib/json.ts` 统一编解码，禁止在 service 里散写 `JSON.parse`。
- 启动时执行 `PRAGMA journal_mode=WAL;` 与 `PRAGMA foreign_keys=ON;`，减少读写锁冲突。
- 改 schema 必须生成 migration；禁止手改 `dev.db`。`DATABASE_URL` 指向不同文件即可隔离 dev/test/e2e。

## 6. 业务规则

### 6.1 统计口径
- 本周：周一开始 00:00 至下周一 00:00，按 `TZ=Asia/Shanghai` 计算。
- 未完成任务：`status.isDone = false` 的任务数。
- 本周完成：`completedAt` 落在本周的任务数。
- 未解决 Bug：`status = 'open'` 的数量。
- 本周工时：本周 `TimeEntry.hours` 之和，保留两位小数。
- 7 天内到期：`dueDate` 在 [今天, 今天+7] 且未完成任务，按日期升序。
- 概览进度环：取当前阶段（今天落在起止区间内，否则取下一个未开始阶段，再否则取最后一个阶段），`items` 已完成数/总数；无清单项时用里程碑 `doneCount/totalCount`。
- 工作台统计：项目总数、全部项目未完成任务数、全部文档数。
- 项目“最近活跃”：项目 `updatedAt`；任务/文档/Bug/日志写操作时同步更新项目 `updatedAt`。
- 任务进入 `isDone=true` 的列时写入 `completedAt`，从已完成列移出时清空。

### 6.2 写操作规则
- 创建任务默认落在 `order` 最小的列。
- 删除状态列：事务内把该列任务迁移到 `isDone=false` 且 `order` 最小的一列；若不存在则禁止删除（400）。
- 状态列重排：按提交的 id 顺序批量更新 `order`。
- 删除项目：级联删除；返回 204；不存在返回 404。
- 归档/软删除：不做。
- 所有创建/更新返回最新完整 DTO；更新使用 PATCH 语义，未传字段不变。
- 子任务与阶段清单采用全量覆盖（前端提交完整数组），服务层在同一事务内重建。
- 工时：`hours` 范围 0.1–24，`date` 不能晚于今天；同一天可多条。
- Bug 转 `resolved` 时写 `resolvedAt`，改回 `open` 时置空。
- 导入备份：校验 `version === 1`，新生成 id，整体在一个事务内插入；任何一步失败全部回滚；项目名重复时追加 `（导入）`。
- CSV 导出：UTF-8 带 BOM，`\r\n` 换行，含逗号/引号/换行的字段用双引号包裹并把 `"` 转义为 `""`。

### 6.3 搜索
- `q` 去空格后少于 1 字符返回空结果；使用 `LIKE '%q%'`（SQLite 大小写不敏感仅限 ASCII，中文按原样匹配）。
- 分组返回：`tasks`、`docs`、`bugs`、`devlogs`，每组最多 20 条，仅返回 `id/title/updatedAt`。
- 不引入全文索引（数据量小）。

### 6.4 上传
- `POST /api/uploads`，字段名 `file`；允许 `image/png`、`image/jpeg`、`image/webp`；≤2MB。
- 文件名 `${uuid}.${ext}`，落盘 `uploads/`，返回 `{ url: "/uploads/xxx.png" }`。
- 静态托管 `/uploads`，设置 `Cache-Control: public, max-age=86400`。
- 删除项目不清理已上传文件（演示项目，由 `db:reset` 与手动清理负责），在 README 说明。

## 7. API 规格

所有响应 JSON；成功创建 201，删除 204；错误统一：
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "参数校验失败", "details": [{ "path": "title", "message": "标题不能为空" }] } }
```
| code | HTTP | 场景 |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | zod 校验失败、业务前置条件不满足 |
| `NOT_FOUND` | 404 | 项目/子资源不存在 |
| `CONFLICT` | 409 | 状态列重名、重复项目名 |
| `PAYLOAD_TOO_LARGE` | 413 | 上传超 2MB |
| `INTERNAL` | 500 | 未捕获异常（日志记录堆栈，响应不暴露） |

### 7.1 关键接口示例
**GET /api/me**
```json
{ "id": "usr_1", "name": "林深", "role": "制作人", "email": "linshen@devhub.local", "avatarColor": "#E4552B" }
```

**GET /api/projects**
```json
{
  "items": [
    { "id": "prj_1", "name": "DevHub 官网改版", "tagline": "让团队每天少开一个会", "cover": "gradient-1",
      "logo": "icon-leaf", "types": ["web"], "stacks": ["react", "node"], "platforms": ["web"],
      "description": "……", "progress": 50, "openTaskCount": 6, "updatedAt": "2026-11-22T10:00:00.000Z" }
  ],
  "summary": { "projectCount": 2, "openTaskCount": 9, "docCount": 5 }
}
```

**GET /api/projects/:id/overview**
```json
{
  "project": { "...": "同项目详情" },
  "currentPhase": {
    "id": "pha_2", "name": "MVP 联调", "goalQuestion": "首次完整流程能否跑通？",
    "startDate": "2026-11-13", "endDate": "2026-12-12",
    "daysLeft": 16, "itemsDone": 6, "itemsTotal": 11
  },
  "stats": { "openTasks": 6, "weekDone": 0, "openBugs": 2, "weekHours": 0 },
  "runningTasks": [{ "id": "tsk_1", "title": "登录态失效处理", "dueDate": "2026-11-28", "labels": ["前端"], "statusName": "进行中" }],
  "pendingBugs": [{ "id": "bug_1", "title": "刷新后筛选条件丢失", "severity": "major", "version": "v0.2.0" }],
  "recentActivities": [{ "id": "act_1", "type": "task", "title": "登录态失效处理", "at": "2026-11-26T03:00:00.000Z" }],
  "dueSoon": [{ "id": "tsk_2", "title": "接口联调", "dueDate": "2026-11-30" }],
  "latestDevlog": { "id": "log_1", "title": "第 3 期：主流程终于跑通", "date": "2026-11-15", "excerpt": "……" }
}
```

**POST /api/projects** 请求：
```json
{ "name": "DevHub 官网改版", "tagline": "让团队每天少开一个会", "description": "……",
  "logo": "icon-leaf", "cover": "gradient-1",
  "types": ["web"], "stacks": ["react"], "platforms": ["web"] }
```
校验：`name` 2–40 字、`tagline` ≤60、`types/stacks/platforms` 至少各 1 项、`cover` 必填；创建成功后同时生成四个默认状态列。

**POST /api/projects/:id/tasks** 请求：
```json
{ "title": "登录态失效处理", "description": "", "statusId": "sts_1",
  "priority": "high", "labels": ["前端"], "dueDate": "2026-11-28",
  "subtasks": [{ "title": "复现", "done": true }, { "title": "修复", "done": false }] }
```

**PATCH /api/tasks/:id**：任意字段子集；`statusId` 指向 `isDone=true` 时写 `completedAt`；子任务数组全量覆盖；写 `Activity` 并更新项目 `updatedAt`。

**POST /api/projects/:id/bugs** 请求：
```json
{ "title": "刷新后筛选条件丢失", "description": "复现步骤……", "version": "v0.2.0", "severity": "major" }
```

**GET /api/projects/:id/bugs/export.csv**：`Content-Type: text/csv; charset=utf-8`，`Content-Disposition: attachment; filename="bugs-<projectId>.csv"`。

其余接口（状态列、阶段、里程碑、文档、日志、工时、搜索、导入导出、重置）按根文档 API 表实现，遵循同一错误格式与 PATCH 语义。

### 7.2 路由挂载顺序
`/api/me` → `/api/projects`（含嵌套资源、export/import）→ 扁平资源（`/api/tasks/:id` 等）→ `/api/uploads` → `/api/dev` → 404 → errorHandler。未匹配的 `/api/*` 返回 JSON 404，非 `/api` 路径在生产回落到 `index.html`。

## 8. 校验与安全
- zod schema 全部 `.strict()`，未知字段报 400；`id` 一律 `cuid()` 或固定前缀 + 随机串。
- 路径参数 `:projectId` 必须存在，否则 404，不能返回空列表掩盖错误。
- 请求体限制 6MB（`express.json({ limit: '6mb' })`），上传单独 2MB。
- CORS 仅允许 `http://localhost:5173` 与 `http://127.0.0.1:5173`；生产同源不需要。
- 不打印请求体；错误日志记录方法、路径、状态与堆栈，仅服务端可见。
- 上传文件不使用原始文件名，禁止路径穿越；静态目录不开目录列表。
- 明确无鉴权，仅在本地运行；`/api/dev/reset` 在生产环境返回 404。

## 9. 测试方案

### 9.1 测试环境
- Vitest + supertest，直接 `import { app }`，不起真实端口。
- `vitest.config.ts` 设置 `env.DATABASE_URL = 'file:./prisma/test.db'`；`globalSetup` 执行 `prisma migrate deploy` 与 `prisma db seed --force`。
- `beforeEach` 清空业务表（按外键顺序 `deleteMany`），再插入本用例 fixture；使用 `vi.setSystemTime` 固定“今天”为 2026-11-26，保证周/天计算可断言。
- 测试文件与被测模块同名：`src/services/__tests__/task.service.test.ts`、`src/routes/__tests__/bugs.test.ts`。

### 9.2 必须覆盖的用例
| 模块 | 用例 |
| --- | --- |
| 项目 | 创建返回 201 与默认四列；缺字段 400 且 `details` 含字段；删除级联清空子表；检索不存在返回 404 |
| 任务 | 新建默认落在第一列；移动到 `isDone` 列写 `completedAt`、移出清空；PATCH 部分字段不覆盖其它字段；子任务全量替换 |
| 状态列 | 删除时任务迁到待办且数量正确；重名返回 409；无可用目标列返回 400 |
| 概览 | 固定时间下 `openTasks/weekDone/openBugs/weekHours` 与 fixture 一致；`dueSoon` 只含 7 天内未完成任务；`currentPhase` 选择正确 |
| Bug | severity 筛选、状态切换写/清 `resolvedAt`；CSV 含 BOM、换行与引号转义正确 |
| 工时 | 周合计按周一边界统计；`hours` 越界 400；删除任务后 `taskId` 置空但记录保留 |
| 上传 | 合法 png 返回 URL 且文件存在；超 2MB 返回 413；错误 MIME 返回 400 |
| 导入导出 | 导出后导入生成新 id；version 不符 400；导入失败整体回滚 |
| 搜索 | 中文关键词命中任务/文档/日志；空 q 返回空分组；每组上限 20 |
| 错误格式 | 400/404/409 响应体结构一致，无堆栈泄漏 |

### 9.3 命令与门槛
```bash
npm run test -w backend          # 必须全绿
npm run test:watch -w backend
npm run typecheck -w backend
```
- 覆盖率目标：`services/` ≥ 80% 行覆盖，`routes/` 关键路径全覆盖；不追求 UI 层覆盖率。
- 每次改 schema 必须同时更新 seed 与相关测试，否则测试库迁移失败视为阻塞问题。

### 9.4 手动联调
```bash
curl http://localhost:4001/api/me
curl http://localhost:4001/api/projects
curl -X POST http://localhost:4001/api/projects -H "Content-Type: application/json" -d '{"name":"测试项目","tagline":"一句话","description":"","logo":null,"cover":"gradient-1","types":["web"],"stacks":["react"],"platforms":["web"]}'
curl -F "file=@cover.png" http://localhost:4001/api/uploads
curl -o bugs.csv http://localhost:4001/api/projects/<id>/bugs/export.csv
```
SQLite 可视化：`npm run db:studio`；重置：`npm run db:reset`。

## 10. 最终效果（验收口径）
- `npm run dev:backend` 启动后打印 `API listening on http://localhost:4001`，`GET /api/me` 返回唯一用户，`GET /api/projects` 返回种子项目与统计。
- 所有接口在无鉴权下可用；正常操作不出现 500，异常均返回统一错误体。
- 数据落在 `prisma/dev.db`，重启进程后不丢失；`db:reset` 可恢复到种子状态，日期始终相对“今天”。
- 上传的图片可通过 `/uploads/<file>` 直接访问；CSV 用 Excel 打开中文不乱码。
- `npm run test` 全绿，`npm run typecheck` 无错误，`npm run build` 产出 `dist/index.js` 并能 `npm run start` 正常服务。
- 删除项目后其任务、Bug、文档、日志、工时、活动全部清理，无孤儿数据。

## 11. 性能与限制
- 单机演示定位：列表不分页（单项目数据 < 500 条），超过再评估。
- SQLite 单写者：写操作集中在 service 的短事务内，避免长事务；开启 WAL 支持并发读。
- 不做缓存层、队列、定时任务；AI 能力不接真实模型。
- 后续换 PostgreSQL：改 `datasource provider` 与 `DATABASE_URL`，JSON 文本字段可迁移为 `Json`，其余 schema 不变。

## 12. 提交前检查
```bash
npm run typecheck -w backend
npm run test -w backend
npm run build -w backend
```
schema 变更需附 migration 文件；接口变更需同步更新根 [agent.md](../agent.md) 的 API 表与 [frontend/agent.md](../frontend/agent.md) 的契约说明。
