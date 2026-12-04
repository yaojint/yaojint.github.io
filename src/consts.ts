/**
 * 站点全局常量。
 * 注意：这里只放可以公开的信息。邮箱等联系方式在未确认公开前保持为空字符串。
 */

export const SITE_TITLE = 'yaojint / Personal Lab';
export const SITE_SHORT_TITLE = 'yaojint';
export const SITE_DESCRIPTION =
  '把想法做成作品，把探索写成记录。在这里整理技术实践、个人创作与日常思考。';
export const SITE_TAGLINE = '把想法做成作品，把探索写成记录。';
export const SITE_SUBTITLE =
  '在这里整理技术实践、个人创作与日常思考，让每一次探索留下可以回看的过程。';

/** 已确认的公开入口。GitHub 用户名来自项目任务书，邮箱待确认后再填。 */
export const GITHUB_URL = 'https://github.com/yaojint';
export const PUBLIC_EMAIL = ''; // 未确认公开邮箱前保持为空，联系页将不显示邮箱

export const NAV_ITEMS = [
  { href: '/', label: '首页' },
  { href: '/projects/', label: '项目' },
  { href: '/journal/', label: '探索' },
  { href: '/life/', label: '生活' },
  { href: '/about/', label: '关于' },
  { href: '/contact/', label: '联系' },
] as const;

/** 三个首页理念模块 */
export const PRINCIPLES = [
  {
    code: 'BUILD',
    title: '做成作品',
    text: '从问题出发，形成具体作品。',
    href: '/projects/',
  },
  {
    code: 'EXPLORE',
    title: '写成记录',
    text: '记录尝试，也整理方法。',
    href: '/journal/',
  },
  {
    code: 'LIVE',
    title: '感受日常',
    text: '关注技术，也感受日常。',
    href: '/life/',
  },
] as const;
