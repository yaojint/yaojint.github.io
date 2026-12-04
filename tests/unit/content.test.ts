import { describe, expect, it } from 'vitest';
import {
  collectTaxonomies,
  estimateReadingTime,
  extractToc,
  featuredOrLatest,
  fixturesEnabled,
  formatDate,
  isPublishable,
  publishedAndSorted,
  relatedEntries,
  slugifyHeading,
  type ContentEntryLike,
} from '../../src/utils/content';

function makeEntry(overrides: Partial<ContentEntryLike['data']> & { id: string }): ContentEntryLike {
  const { id, ...data } = overrides;
  return {
    id,
    body: '',
    data: {
      draft: false,
      publishApproved: true,
      fixture: false,
      featured: false,
      date: new Date('2026-01-01'),
      tags: [],
      category: 'AI 与技术',
      ...data,
    },
  };
}

describe('发布规则 isPublishable', () => {
  it('草稿不可发布', () => {
    expect(isPublishable(makeEntry({ id: 'a', draft: true }))).toBe(false);
  });

  it('未批准不可发布', () => {
    expect(isPublishable(makeEntry({ id: 'a', publishApproved: false }))).toBe(false);
  });

  it('非草稿且已批准可发布', () => {
    expect(isPublishable(makeEntry({ id: 'a' }))).toBe(true);
  });

  it('测试夹具默认不可发布，开启 E2E 开关后可见', () => {
    const fixture = makeEntry({ id: 'f', fixture: true });
    expect(isPublishable(fixture)).toBe(false);
    expect(isPublishable(fixture, { PUBLIC_E2E_FIXTURES: 'true' })).toBe(true);
  });

  it('fixturesEnabled 只认精确字符串 true', () => {
    expect(fixturesEnabled({ PUBLIC_E2E_FIXTURES: '1' })).toBe(false);
    expect(fixturesEnabled({ PUBLIC_E2E_FIXTURES: 'true' })).toBe(true);
  });
});

describe('publishedAndSorted', () => {
  it('过滤不可发布条目并按日期倒序', () => {
    const entries = [
      makeEntry({ id: 'old', date: new Date('2026-01-01') }),
      makeEntry({ id: 'draft', draft: true, date: new Date('2026-03-01') }),
      makeEntry({ id: 'new', date: new Date('2026-02-01') }),
    ];
    const result = publishedAndSorted(entries);
    expect(result.map((e) => e.id)).toEqual(['new', 'old']);
  });

  it('空集合返回空数组（零内容可构建）', () => {
    expect(publishedAndSorted([])).toEqual([]);
  });
});

describe('featuredOrLatest', () => {
  it('精选优先，不足用最新补齐，最多 limit 条', () => {
    const entries = [
      makeEntry({ id: 'a', date: new Date('2026-01-01') }),
      makeEntry({ id: 'b', date: new Date('2026-02-01'), featured: true }),
      makeEntry({ id: 'c', date: new Date('2026-03-01') }),
      makeEntry({ id: 'd', date: new Date('2026-04-01') }),
    ];
    expect(featuredOrLatest(entries, 3).map((e) => e.id)).toEqual(['b', 'd', 'c']);
    expect(featuredOrLatest(entries, 2)).toHaveLength(2);
  });
});

describe('estimateReadingTime', () => {
  it('纯中文约 400 字/分钟', () => {
    expect(estimateReadingTime('汉'.repeat(800))).toBe(2);
  });

  it('忽略代码块，至少 1 分钟', () => {
    expect(estimateReadingTime('```\n' + 'code\n'.repeat(1000) + '```短')).toBe(1);
  });
});

describe('extractToc / slugifyHeading', () => {
  it('提取二三级标题，忽略代码块', () => {
    const md = '# 一级（忽略）\n## 第二部分\n```\n## 假标题\n```\n### 小节 A\n正文';
    expect(extractToc(md)).toEqual([
      { depth: 2, slug: '第二部分', text: '第二部分' },
      { depth: 3, slug: '小节-a', text: '小节 A' },
    ]);
  });

  it('slugifyHeading 处理中英文混合', () => {
    expect(slugifyHeading('第二部分：Astro 配置')).toBe('第二部分astro-配置');
  });
});

describe('relatedEntries', () => {
  it('同分类优先，其次共享标签，排除自身与不可发布集合之外的内容', () => {
    const current = makeEntry({
      id: 'cur',
      category: 'AI 与技术',
      tags: ['astro'],
      date: new Date('2026-01-01'),
    });
    const sameCat = makeEntry({
      id: 'same-cat',
      category: 'AI 与技术',
      date: new Date('2025-12-01'),
    });
    const sameTag = makeEntry({
      id: 'same-tag',
      category: '数字生活',
      tags: ['astro'],
      date: new Date('2026-02-01'),
    });
    const unrelated = makeEntry({
      id: 'unrelated',
      category: '数字生活',
      date: new Date('2026-03-01'),
    });
    const result = relatedEntries(current, [current, unrelated, sameTag, sameCat], 3);
    expect(result.map((e) => e.id)).toEqual(['same-cat', 'same-tag', 'unrelated']);
  });
});

describe('collectTaxonomies', () => {
  it('聚合分类与标签并排序，空集合返回空', () => {
    const entries = [
      makeEntry({ id: 'a', category: 'AI 与技术', tags: ['astro', 'snn'] }),
      makeEntry({ id: 'b', category: '科研笔记', tags: ['astro'] }),
    ];
    expect(collectTaxonomies(entries)).toEqual({
      categories: ['AI 与技术', '科研笔记'],
      tags: ['astro', 'snn'],
    });
    expect(collectTaxonomies([])).toEqual({ categories: [], tags: [] });
  });
});

describe('formatDate', () => {
  it('格式化为 YYYY-MM-DD', () => {
    expect(formatDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});
