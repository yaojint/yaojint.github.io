# yaojint / Personal Lab

> 把想法做成作品，把探索写成记录。

一个以「个人实验室」为定位的简体中文个人品牌网站，展示项目、技术探索、生活记录与联系方式。

- 目标仓库：`yaojint/yaojint.github.io`（GitHub 用户主页仓库）
- 目标地址：<https://yaojint.github.io/>
- 技术栈：Astro 5 + TypeScript（strictest）+ CSS Variables + Markdown Content Collections + Pagefind + GitHub Actions / GitHub Pages
- 设计：Personal Lab 风格，深色主题为基准，提供协调的浅色主题；默认跟随系统，可手动切换并记住选择

## 本地开发

要求：Node.js ≥ 22、npm。

```bash
npm ci
npm run dev
```

开发服务器默认运行在 `http://localhost:4321/`。

## 常用命令

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 正式构建到 `dist/` |
| `npm run build:search` | 基于 `dist/` 生成 Pagefind 搜索索引 |
| `npm run preview` | 本地预览正式构建 |
| `npm run check` | Astro / TypeScript 类型检查 |
| `npm run check:content` | 内容 schema、slug、链接与封面 alt 校验 |
| `npm run test` | 发布规则、目录、阅读时间等单元测试 |
| `npm run check:dist` | 构建产物、草稿隔离、密钥扫描与必备资源检查 |
| `npm run test:e2e` | 构建含夹具的测试站点并运行浏览器端 E2E（需要本机 Chrome） |
| `npm run verify` | 类型检查 → 内容校验 → 单测 → 构建 → 搜索索引 → 产物检查 |

## 内容与发布

内容位于 `src/content/`，分为 `projects`、`journal`、`life` 三个集合。每篇内容为独立 Markdown 文件。

**统一发布规则：只有 `draft: false` 且 `publishApproved: true` 的条目才会公开。**

草稿不会生成详情页，也不会进入列表、筛选、相关文章、搜索、RSS 或 Sitemap。`fixture: true` 的条目是自动化测试夹具，只在 E2E 测试构建中出现，不会进入正式部署产物。

新增内容无需修改页面组件。详细字段说明见 [CONTENT_GUIDE.md](./CONTENT_GUIDE.md)。

## 部署

推送到 `main` 分支后，`deploy.yml` 会自动执行检查、构建、浏览器测试，并部署到 GitHub Pages。Pull Request 只运行 `ci.yml` 检查，不部署生产环境。

首次部署需要在 GitHub 上完成仓库创建、认证与 Pages Source 设置。准确步骤见 [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)。

## 目录结构

```text
.
├── .github/workflows/       # CI 与 Pages 自动部署
├── public/                  # 可直接公开的静态资源（favicon / OG / robots）
├── scripts/                 # 内容校验与构建产物检查
├── src/
│   ├── components/          # Header / Footer / 卡片 / 目录 / 筛选等
│   ├── content/             # projects / journal / life 三个内容集合
│   ├── content.config.ts    # Content Collections Schema 与发布字段
│   ├── layouts/             # BaseLayout（SEO / 主题 / 阅读进度）
│   ├── pages/               # 六个主页面、详情页、搜索、RSS、404
│   ├── styles/              # 设计系统（CSS Variables / 深浅主题 / 响应式）
│   └── utils/               # 发布规则、目录、相关文章等纯函数
└── tests/                   # 单元测试与浏览器 E2E
```

## 文档索引

- [CONTENT_GUIDE.md](./CONTENT_GUIDE.md)：如何新增、审核与发布内容
- [SITE_ARCHITECTURE.md](./SITE_ARCHITECTURE.md)：站点架构与实现说明
- [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)：仓库、Pages 与回滚步骤
- [CONTENT_REVIEW_CHECKLIST.md](./CONTENT_REVIEW_CHECKLIST.md)：公开前内容与隐私检查清单
- [BUILD_REPORT.md](./BUILD_REPORT.md)：本次实际构建、测试与部署状态报告

## 隐私与真实性

本仓库不存放医院内部资料、患者信息、内部代码、私人文件、未授权研究资料、API Key、Token、密码或环境变量。示例内容均为明确标注的草稿或测试夹具，不会作为正式内容发布。
