/**
 * 内容查询与发布规则（纯函数，可在 vitest 中直接测试）。
 *
 * 全站统一发布规则：
 *   可发布 = draft === false 且 publishApproved === true
 *   测试夹具（fixture === true）仅在显式开启 E2E 开关时可见。
 */

export interface PublishableData {
  draft: boolean;
  publishApproved: boolean;
  fixture?: boolean;
  date: Date;
  tags: string[];
  category: string;
  featured: boolean;
}

export interface ContentEntryLike {
  id: string;
  body?: string;
  data: PublishableData;
}

/** E2E 测试构建开关：仅当 PUBLIC_E2E_FIXTURES=true 时夹具条目可见。 */
export function fixturesEnabled(env: Record<string, string | undefined> = {}): boolean {
  return env.PUBLIC_E2E_FIXTURES === 'true';
}

/** 单条内容是否允许公开发布。 */
export function isPublishable(
  entry: ContentEntryLike,
  env: Record<string, string | undefined> = {},
): boolean {
  if (entry.data.draft) return false;
  if (!entry.data.publishApproved) return false;
  if (entry.data.fixture && !fixturesEnabled(env)) return false;
  return true;
}

/** 过滤出可发布条目，并按日期从新到旧排序。 */
export function publishedAndSorted<T extends ContentEntryLike>(
  entries: T[],
  env: Record<string, string | undefined> = {},
): T[] {
  return entries
    .filter((e) => isPublishable(e, env))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** 取精选条目（最多 limit 条），不足时用最新条目补齐。 */
export function featuredOrLatest<T extends ContentEntryLike>(
  entries: T[],
  limit: number,
  env: Record<string, string | undefined> = {},
): T[] {
  const published = publishedAndSorted(entries, env);
  const featured = published.filter((e) => e.data.featured);
  const rest = published.filter((e) => !e.data.featured);
  return [...featured, ...rest].slice(0, limit);
}

/** 估算中文为主的 Markdown 阅读时间（分钟，向上取整，至少 1 分钟）。 */
export function estimateReadingTime(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ') // 去掉代码块
    .replace(/[#>*`\-|[\]()!]/g, '')
    .replace(/\s+/g, '');
  // 中文按字符计（约 400 字/分钟），英文按单词计（约 200 词/分钟）
  const cjk = (text.match(/[一-鿿]/g) ?? []).length;
  const words = (text.replace(/[一-鿿]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length;
  const minutes = cjk / 400 + words / 200;
  return Math.max(1, Math.ceil(minutes));
}

/** 从 Markdown 正文提取标题层级，用于自动目录。 */
export interface TocItem {
  depth: 2 | 3;
  slug: string;
  text: string;
}

export function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, '')
    .replace(/\s+/g, '-');
}

export function extractToc(markdown: string): TocItem[] {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, '');
  const items: TocItem[] = [];
  for (const line of withoutCode.split('\n')) {
    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (!match || !match[1] || !match[2]) continue;
    const text = match[2].replace(/[#`]/g, '').trim();
    items.push({
      depth: match[1].length as 2 | 3,
      slug: slugifyHeading(text),
      text,
    });
  }
  return items;
}

/**
 * 相关文章：同分类优先，其次共享标签数量，再按日期排序。
 * 输入必须已经是「可发布」集合，保证草稿不会进入相关推荐。
 */
export function relatedEntries<T extends ContentEntryLike>(
  current: T,
  all: T[],
  limit = 3,
): T[] {
  return all
    .filter((e) => e.id !== current.id)
    .map((e) => {
      const sharedTags = e.data.tags.filter((t) => current.data.tags.includes(t)).length;
      const sameCategory = e.data.category === current.data.category ? 1 : 0;
      return { entry: e, score: sameCategory * 10 + sharedTags };
    })
    .sort((a, b) => b.score - a.score || b.entry.data.date.valueOf() - a.entry.data.date.valueOf())
    .slice(0, limit)
    .map((x) => x.entry);
}

/** 集合内实际出现的分类与标签（用于筛选器，空集合返回空数组，不生成空分类页）。 */
export function collectTaxonomies<T extends ContentEntryLike>(entries: T[]): {
  categories: string[];
  tags: string[];
} {
  const categories = new Set<string>();
  const tags = new Set<string>();
  for (const e of entries) {
    categories.add(e.data.category);
    for (const t of e.data.tags) tags.add(t);
  }
  return { categories: [...categories].sort(), tags: [...tags].sort() };
}

/** 集合路由基准路径。 */
export function collectionBase(collection: string): string {
  switch (collection) {
    case 'projects':
      return '/projects';
    case 'journal':
      return '/journal';
    case 'life':
      return '/life';
    default:
      throw new Error(`未知内容集合: ${collection}`);
  }
}

/** 格式化日期为 YYYY-MM-DD（等宽字体展示）。 */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
