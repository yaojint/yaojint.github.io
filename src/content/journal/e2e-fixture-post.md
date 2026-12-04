---
title: E2E 测试夹具文章（非正式内容）
description: 自动化测试专用夹具，验证文章详情页、目录、相关文章与搜索，仅在测试构建中出现。
date: 2026-02-10
category: AI 与技术
tags: [fixture, e2e, 搜索测试]
draft: false
publishApproved: true
featured: false
fixture: true
---

## 第一部分：渲染验证

这个夹具用于验证文章详情页的基本渲染，包括标题层级、目录生成与阅读时间估算。

夹具关键词：fixturesearchtoken，用于验证全文搜索能找到本页。

## 第二部分：中英文混合

中英文混排 Mixed Content 测试：Astro、Pagefind、GitHub Actions。

### 小节：三级标题

验证目录包含三级标题。

## 第三部分：链接与代码

验证 [站内链接](/about/) 与代码片段 `console.log('fixture')` 的渲染。
