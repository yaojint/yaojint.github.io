# 站点架构

## 1. 总体架构

```text
Markdown 内容（src/content）
        │
        ▼
Content Collections Schema（src/content.config.ts）
        │  校验字段 / 日期 / 分类 / slug / 封面 alt
        ▼
统一发布规则（src/utils/content.ts）
        │  仅 draft=false 且 publishApproved=true
        ▼
Astro 静态路由生成
        ├── 六个主页面
        ├── 项目 / 文章 / 随笔详情页
        ├── RSS
        ├── Sitemap（@astrojs/sitemap）
        └── 404
        │
        ▼
Pagefind 静态全文搜索索引（构建后生成）
        │
        ▼
GitHub Actions 检查与构建
        │
        ▼
GitHub Pages（Actions 部署，同一份已验证 dist/）
```

站点是纯静态站点：没有数据库、后端、登录系统或大型客户端框架。导航、正文、链接与内容在禁用 JavaScript 时仍可阅读；主题切换、筛选、阅读进度与搜索属于渐进增强。

## 2. 技术栈

| 层级 | 选型 | 说明 |
|---|---|---|
| 静态站点生成 | Astro 5.18.2 | 稳定且兼容 Node 22；静态输出 |
| 类型系统 | TypeScript 5.9.3 | `astro/tsconfigs/strictest` |
| 内容管理 | Markdown + Content Collections | `src/content.config.ts` 统一 Schema |
| 样式 | CSS Variables + 原生 CSS | 双主题、响应式、无 UI 框架 |
| 搜索 | Pagefind 1.6.0 | 构建后生成静态索引 |
| RSS / Sitemap | `@astrojs/rss` / `@astrojs/sitemap` | 统一发布规则 |
| 图像处理 | sharp | 本地图像资源 |
| 测试 | Vitest + Playwright Core | 纯函数单测 + 本机 Chrome E2E |
| CI/CD | GitHub Actions + GitHub Pages | PR 检查、main 自动部署 |

## 3. 路由

| 路径 | 页面 |
|---|---|
| `/` | 首页：定位、理念、精选项目、最新探索、关于、生活、联系 |
| `/projects/` | 项目列表与分类/标签筛选 |
| `/projects/<slug>/` | 项目详情 |
| `/journal/` | 探索列表与分类/标签筛选 |
| `/journal/<slug>/` | 文章详情、目录、相关文章、阅读进度 |
| `/life/` | 生活列表与分类/标签筛选 |
| `/life/<slug>/` | 生活文章详情 |
| `/about/` | 关于（仅已核实信息） |
| `/contact/` | 联系（GitHub；邮箱确认后才显示） |
| `/search/` | Pagefind 全文搜索 |
| `/rss.xml` | RSS |
| `/sitemap-index.xml` | Sitemap 索引 |
| `/404.html` | 自定义 404 |

## 4. 发布规则

`src/utils/content.ts` 是唯一发布规则来源：

```ts
isPublishable(entry) =
  !entry.data.draft &&
  entry.data.publishApproved &&
  (!entry.data.fixture || PUBLIC_E2E_FIXTURES === 'true')
```

详情页的 `getStaticPaths()` 只接收过滤后的集合，因此草稿不会生成页面。列表、首页、相关文章、RSS、Sitemap 与 Pagefind 都建立在实际生成的公开页面之上，天然排除草稿。

## 5. 设计系统

- 深色主题：背景 `#0B1120`、卡片 `#131D30`、主文字 `#E8EEF7`、辅助文字 `#A3B2C7`、主强调 `#6EA8FE`、次强调 `#59D8C5`、边框 `#26354D`。
- 浅色主题：协调的冷白背景与深色文字，强调色加深以保证对比度。
- 中文使用系统无衬线字体栈；日期、编号、代码使用等宽字体栈。
- 最大内容宽度约 1200px，正文阅读区约 720px。
- 科技感来自网格、细线、模块编号与对齐，不使用满屏粒子、闪烁或复杂 3D。
- 动画简短，并支持 `prefers-reduced-motion`。
- 移动断点 760px；E2E 覆盖 360 / 768 / 1440px。

## 6. 组件与工具

- `BaseLayout`：统一 Head、SEO、Canonical、Open Graph、JSON-LD、主题引导与阅读进度。
- `Header` / `Footer`：统一导航与页脚；移动端菜单为渐进增强。
- `ProjectCard` / `EntryRow` / `Toc` / `FilterBar` / `EmptyState` / `ThemeToggle`：可复用展示组件。
- `src/utils/content.ts`：发布过滤、精选、阅读时间、目录提取、相关文章、分类聚合、日期格式化。
- `scripts/check-dist.mjs`：产物必备资源、草稿/夹具隔离、密钥扫描、HTML 元信息检查。
- `scripts/validate-content.mjs`：独立内容校验。

## 7. 测试策略

1. **单元测试**：发布规则、草稿隔离、精选排序、阅读时间、目录、相关文章、分类聚合。
2. **内容校验**：Schema、slug、日期、链接、封面 alt。
3. **构建产物检查**：关键页面、RSS、Sitemap、Pagefind、密钥扫描、草稿/夹具零泄漏。
4. **浏览器 E2E**：使用 `fixture: true` 的无敏感测试内容，在 `dist-e2e/` 单独构建；覆盖页面、导航、手机菜单、主题、筛选、搜索、目录、相关文章、404、SEO、无障碍、对比度与三档视口横向溢出。
5. **禁 JS 检查**：核心标题、导航与正文仍可读。

E2E 夹具不会进入正式 `dist/`，也不会部署到生产网站。
