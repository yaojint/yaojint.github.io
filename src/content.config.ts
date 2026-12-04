import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * 统一的内容发布规则：
 * - draft 默认 true（先当草稿）
 * - publishApproved 默认 false（未明确批准不公开）
 * - 只有 draft=false 且 publishApproved=true 的条目才会出现在
 *   详情页、列表、筛选、相关文章、搜索、RSS 与 Sitemap 中。
 * - fixture=true 为无敏感信息的测试夹具，仅在 E2E 测试构建中发布。
 */

const baseFields = {
  title: z.string().min(1),
  description: z.string().min(1),
  date: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  tags: z.array(z.string()).default([]),
  cover: z.string().optional(),
  coverAlt: z.string().optional(),
  draft: z.boolean().default(true),
  publishApproved: z.boolean().default(false),
  featured: z.boolean().default(false),
  fixture: z.boolean().default(false),
};

/** 有封面时必须提供 coverAlt，保证可访问性。 */
function requireCoverAlt(
  data: { cover?: string | undefined; coverAlt?: string | undefined },
  ctx: z.RefinementCtx,
) {
  if (data.cover && (!data.coverAlt || data.coverAlt.trim().length === 0)) {
    ctx.addIssue({
      code: 'custom',
      message: '设置了 cover 时必须填写 coverAlt（封面图片的替代文本）',
      path: ['coverAlt'],
    });
  }
}

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z
    .object({
      ...baseFields,
      category: z.enum(['科研探索', '工程实践', '开源项目', '个人创作']),
      repoUrl: z.string().url().optional(),
      demoUrl: z.string().url().optional(),
    })
    .superRefine(requireCoverAlt),
});

const journal = defineCollection({
  loader: glob({ base: './src/content/journal', pattern: '**/*.md' }),
  schema: z
    .object({
      ...baseFields,
      category: z.enum(['AI 与技术', '科研笔记', '数字生活', '职业与成长']),
    })
    .superRefine(requireCoverAlt),
});

const life = defineCollection({
  loader: glob({ base: './src/content/life', pattern: '**/*.md' }),
  schema: z
    .object({
      ...baseFields,
      category: z.enum(['生活观察', '读书笔记', '学习记录', '旅行与日常']),
    })
    .superRefine(requireCoverAlt),
});

export const collections = { projects, journal, life };
