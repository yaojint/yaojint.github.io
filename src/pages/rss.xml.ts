import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';
import { SITE_TITLE, SITE_DESCRIPTION } from '@/consts';
import { publishedAndSorted } from '@/utils/content';

/**
 * RSS：合并探索与生活两个文章集合，仅包含可发布内容。
 * 项目详情页不进入 RSS（项目更新通过列表页呈现）。
 */
export async function GET(context: APIContext) {
  const env = import.meta.env as unknown as Record<string, string | undefined>;
  const journal = publishedAndSorted(await getCollection('journal'), env);
  const life = publishedAndSorted(await getCollection('life'), env);

  const items = [
    ...journal.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/journal/${post.id}/`,
      categories: [post.data.category, ...post.data.tags],
    })),
    ...life.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/life/${post.id}/`,
      categories: [post.data.category, ...post.data.tags],
    })),
  ].sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());

  return rss({
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    site: context.site ?? 'https://yaojint.github.io',
    items,
    customData: '<language>zh-CN</language>',
  });
}
