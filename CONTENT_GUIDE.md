# 内容管理指南

本指南说明如何新增、审核与发布项目、探索笔记和生活记录。新增内容不需要修改页面组件。

## 1. 内容集合与目录

| 集合 | 目录 | 详情路由 | 分类 |
|---|---|---|---|
| 项目 | `src/content/projects/` | `/projects/<slug>/` | 科研探索、工程实践、开源项目、个人创作 |
| 探索 | `src/content/journal/` | `/journal/<slug>/` | AI 与技术、科研笔记、数字生活、职业与成长 |
| 生活 | `src/content/life/` | `/life/<slug>/` | 生活观察、读书笔记、学习记录、旅行与日常 |

文件名即路由 slug，必须使用**小写英文、数字与连字符**，例如 `visual-decoding-notes.md`。避免使用中文、空格、大写和下划线。

## 2. Frontmatter 字段

共同字段：

```yaml
---
title: 文章标题
description: 一句话摘要，用于列表、SEO 与搜索展示
date: 2026-12-04
category: AI 与技术
tags: [astro, typescript]
draft: true
publishApproved: false
featured: false
---
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `title` | 是 | 标题，建议 6–40 字，避免极端长标题 |
| `description` | 是 | 摘要，建议 50–120 字 |
| `date` | 是 | 首次发布日期，格式 `YYYY-MM-DD` |
| `updatedDate` | 否 | 最近更新日期，格式同上 |
| `category` | 是 | 必须使用上表中的分类值 |
| `tags` | 否 | 字符串数组，建议 2–5 个 |
| `cover` | 否 | 本地图片路径；当前版本作为元数据保留 |
| `coverAlt` | 有条件 | 设置 `cover` 时必填，Schema 会强制校验 |
| `draft` | 否 | 默认 `true`，草稿不公开 |
| `publishApproved` | 否 | 默认 `false`，未批准不公开 |
| `featured` | 否 | 默认 `false`，首页精选优先展示 |
| `fixture` | 否 | 默认 `false`，仅测试使用，不要手动开启 |

项目额外字段：

```yaml
repoUrl: https://github.com/example/repo
demoUrl: https://example.com/demo
```

两个字段都必须是完整的 HTTP/HTTPS URL；没有时省略。

## 3. 发布流程

1. 新建 Markdown 文件，保持 `draft: true`、`publishApproved: false`。
2. 运行 `npm run dev` 本地撰写与预览。
3. 运行 `npm run check:content` 校验字段。
4. 完成 [CONTENT_REVIEW_CHECKLIST.md](./CONTENT_REVIEW_CHECKLIST.md) 审核。
5. 确认可公开后，同时改为：
   ```yaml
   draft: false
   publishApproved: true
   ```
6. 提交并推送到 `main`，自动部署生效。

**只要 `draft` 仍为 `true`，或 `publishApproved` 仍为 `false`，内容就不会发布。**

## 4. 草稿与隐私

- 草稿正文会留在 Git 仓库中，可能被他人看到，**不要写入任何敏感信息**。
- 私人图片和附件不要放进 `public/`；`public/` 中所有文件都会直接公开。
- 未授权的项目数据、内部代码、患者信息、凭据等一律不得写入仓库。
- 测试夹具 `fixture: true` 只允许包含无敏感、非个人的测试内容。

## 5. 图片与链接

- 使用本地资源，设置合理尺寸，必须填写 `coverAlt`。
- 正文图片使用 Markdown 语法，并补充替代文本：`![说明](./image.png)`。
- 外部链接使用完整 URL，提交前确认可访问且适合公开。
- 不使用不稳定的第三方图片服务，不默认接入追踪与广告。

## 6. 项目详情推荐结构

```markdown
## 背景
## 问题
## 本人职责
## 方案选择
## 实现过程
## 结果与局限
## 后续方向
## 公开链接
```

所有职责、指标与结果必须真实可核实。资料不足的章节直接省略，不要编造。

## 7. 自动化行为

- 列表、首页、相关文章自动读取内容集合。
- 目录由正文二、三级标题自动生成。
- 阅读时间根据中文字符与英文单词估算。
- RSS 合并探索与生活的可发布文章。
- Pagefind 在正式构建后生成搜索索引，只索引实际生成的公开页面。
- 删除内容文件后，列表、详情、RSS、Sitemap 与搜索索引会在下次构建自动更新。
