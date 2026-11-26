# DevHub 研发项目管理

一个面向通用软件开发团队的研发项目管理系统（**MVP 版本**），前后端分离架构，数据持久化在 SQLite。

## 技术栈

| 层 | 方案 |
| --- | --- |
| 前端 | React 19 + TypeScript + Vite + Tailwind CSS 4 |
| 后端 | Node.js + Express 5 + TypeScript |
| 数据库 | SQLite + Prisma |
| 参数校验 | zod |
| 服务端状态 | @tanstack/react-query |
| 路由 | react-router-dom 7 |
| Markdown | react-markdown + remark-gfm |
| 日期 | dayjs |
| AI 助手 | DeepSeek（可选接入） |

## 功能模块

- **工作台**：项目统计、新建项目、导入/导出备份、项目卡片列表
- **项目概览**：当前阶段与进度环、统计卡、进行中任务、待处理 Bug、到期提醒、最新日志
- **任务看板**：按状态分列、拖拽、标签筛选、子任务
- **路线图 / 里程碑**：阶段与清单勾选、里程碑进度自动关联、日期取阶段最后一天
- **日历**：月视图、任务截止日与里程碑自动落位、当日日程
- **工时**：计时器、补记、周统计
- **文档**：Markdown 编辑与预览、自动保存
- **Bug 追踪**：记录/筛选/统计、CSV 导出、与任务状态联动
- **开发日志**：Markdown、封面、关联任务/文档
- **版本管理**：版本号与发布状态
- **AI 助手**：项目数据上下文 + 快捷指令（可选接入 DeepSeek）

## 目录结构

```
.
├── frontend/                # React 前端（Vite）
│   └── src/
│       ├── api/             # fetch 封装与接口
│       ├── hooks/           # React Query hooks
│       ├── components/      # layout / ui / feature
│       └── pages/           # 工作台 + 项目各页面
├── backend/                 # Express API 服务
│   ├── prisma/              # schema、migrations、seed
│   └── src/
│       ├── routes/          # 参数解析与响应
│       ├── services/        # 业务逻辑与事务
│       └── schemas/         # zod 校验
└── test/                    # 测试用例清单与黄金数据
```

## 快速开始

### 环境要求

- Node.js >= 18

### 安装与启动

```bash
npm install

# 复制环境变量模板并填写（数据库地址、端口等）
# Windows: copy backend\.env.example backend\.env
cp backend/.env.example backend/.env

npm run dev
```

启动后：前端 http://localhost:5173 ，后端 http://localhost:3001 。

### 数据库

```bash
npm run db:migrate   # 应用迁移并生成 Prisma Client
npm run db:seed      # 写入演示数据
npm run db:reset     # 重建数据库并重新 seed
```

### 测试与检查

```bash
npm run typecheck    # 前后端类型检查
npm run lint         # ESLint
npm run test         # 前后端测试
npm run build        # 构建前后端产物
```

## 环境变量

`backend/.env`（示例见 `backend/.env.example`）：

| 变量 | 说明 |
| --- | --- |
| `PORT` | 后端服务端口，默认 3001 |
| `DATABASE_URL` | SQLite 数据库文件，如 `file:./dev.db` |
| `NODE_ENV` | `development` / `production` / `test` |
| `TZ` | 时区，默认 `Asia/Shanghai` |
| `DEEPSEEK_API_KEY` | DeepSeek API Key（可选，用于 AI 助手） |
| `DEEPSEEK_BASE_URL` | DeepSeek API 地址 |
| `DEEPSEEK_MODEL` | DeepSeek 模型名，默认 `deepseek-chat` |

## 说明

- 无真实登录，数据库预置一个模拟用户，右上角展示头像与菜单。
- 业务数据全部通过 REST API 持久化到 SQLite，前端 localStorage 仅存界面偏好。
- 提供「重置演示数据」接口，可一键恢复种子数据。
