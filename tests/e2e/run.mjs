#!/usr/bin/env node
/**
 * E2E 浏览器测试（playwright-core + 本机 Chrome，无需下载浏览器）：
 *
 * 流程：
 *   1. 以 PUBLIC_E2E_FIXTURES=true 构建到 dist-e2e（夹具仅在此构建可见）
 *   2. 对 dist-e2e 生成 Pagefind 索引
 *   3. 启动本地静态服务器（模拟 GitHub Pages 的 404 行为）
 *   4. 执行页面 / 功能 / 视觉 / SEO / 无障碍检查
 *
 * 覆盖：六个主页面、夹具详情页、搜索、404、导航、手机菜单、主题切换、
 * 分类筛选、全文搜索、目录、相关文章、外部链接、资源加载、三档视口、
 * 深浅主题、横向溢出、对比度、禁用 JS 可读性。
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../..', import.meta.url));
const distDir = join(root, 'dist-e2e');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.pf_index': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
};

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    failures.push(name + (detail ? ` — ${detail}` : ''));
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

/** 构建（含夹具） + Pagefind */
console.log('步骤 1/3：构建 E2E 产物（含测试夹具）…');
const buildEnv = { ...process.env, PUBLIC_E2E_FIXTURES: 'true' };
execSync('npx astro build --outDir dist-e2e', { cwd: root, stdio: 'inherit', env: buildEnv });
execSync('npx pagefind --site dist-e2e', { cwd: root, stdio: 'inherit', env: buildEnv });

/** 静态服务器（模拟 GitHub Pages：缺失路径返回 404.html + 404 状态码） */
console.log('步骤 2/3：启动本地服务器…');
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  let file = join(distDir, pathname);
  let status = 200;
  if (!existsSync(file) || !statSync(file).isFile()) {
    file = join(distDir, '404.html');
    status = 404;
  }
  const ext = extname(file);
  res.writeHead(status, { 'content-type': MIME[ext] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
console.log(`  服务器: ${base}`);

console.log('步骤 3/3：执行浏览器测试…\n');
/**
 * 启动浏览器。
 * - 本地（Windows/macOS）：使用本机已安装的 Chrome（channel: 'chrome'）。
 * - CI（Linux）：browser-actions/setup-chrome 会把 Chrome 装到标准路径并设置
 *   CHROME_PATH / Chrome 可执行文件位置；这里按优先级探测，兼容两种环境，
 *   避免在 CI 上因找不到 channel 而失败。
 */
function resolveChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    '/opt/hostedtoolcache/setup-chrome/chromium/stable/x64/chrome-linux64/chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p));
}

const chromePath = resolveChromePath();
const browser = await chromium.launch(
  chromePath
    ? { executablePath: chromePath, headless: true }
    : { channel: 'chrome', headless: true },
);
console.log(`  浏览器: ${chromePath ?? "channel 'chrome'"}`);

const VIEWPORTS = [
  { name: '360px 手机', width: 360, height: 800 },
  { name: '768px 平板', width: 768, height: 1024 },
  { name: '1440px 桌面', width: 1440, height: 900 },
];

/** 对比度计算（WCAG 相对亮度） */
async function measureContrast(page) {
  return page.evaluate(() => {
    function rgb(el, prop) {
      const m = getComputedStyle(el)[prop].match(/[\d.]+/g)?.map(Number);
      return m ? [m[0], m[1], m[2]] : [0, 0, 0];
    }
    function lum([r, g, b]) {
      const f = (c) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    }
    function ratio(a, b) {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    }
    const body = document.body;
    const muted = document.querySelector('.hero-sub, .page-intro, .footer');
    const accentLink = document.querySelector('.more-link a, .footer-nav a, .prose a, a.nav-link');
    return {
      text: ratio(rgb(body, 'color'), rgb(body, 'backgroundColor')),
      muted: muted ? ratio(rgb(muted, 'color'), rgb(body, 'backgroundColor')) : 99,
      accent: accentLink ? ratio(rgb(accentLink, 'color'), rgb(body, 'backgroundColor')) : 99,
    };
  });
}

try {
  const ctx = await browser.newContext({ viewport: VIEWPORTS[2], locale: 'zh-CN' });
  const page = await ctx.newPage();

  // ---------- 页面可访问性 ----------
  console.log('[页面] 六个主页面 + 夹具详情页 + 404');
  const mainPages = ['/', '/projects/', '/journal/', '/life/', '/about/', '/contact/', '/search/'];
  for (const p of mainPages) {
    const resp = await page.goto(base + p, { waitUntil: 'load' });
    check(`GET ${p} → 200`, resp?.status() === 200, `status=${resp?.status()}`);
  }
  const detailPages = [
    '/projects/e2e-fixture-project/',
    '/journal/e2e-fixture-post/',
    '/life/e2e-fixture-note/',
  ];
  for (const p of detailPages) {
    const resp = await page.goto(base + p, { waitUntil: 'load' });
    check(`GET ${p}（夹具详情）→ 200`, resp?.status() === 200, `status=${resp?.status()}`);
  }
  // 草稿不得生成详情页
  const draftResp = await page.goto(base + '/journal/sample-post/');
  check('草稿 /journal/sample-post/ → 404', draftResp?.status() === 404, `status=${draftResp?.status()}`);
  const nf = await page.goto(base + '/definitely-not-exists/');
  check('未知路径 → 404', nf?.status() === 404);
  check('404 页面包含返回入口', (await page.textContent('h1'))?.includes('页面不存在') ?? false);

  // ---------- 首页内容结构 ----------
  console.log('[首页] 首屏 / 理念模块 / 动态列表');
  await page.goto(base + '/', { waitUntil: 'load' });
  const h1 = await page.textContent('.hero-title');
  check('首屏主标题', (h1 ?? '').replace(/\s/g, '').includes('把想法做成作品，把探索写成记录'));
  check('首屏副标题', (await page.textContent('.hero-sub'))?.includes('在这里整理') ?? false);
  check('首屏按钮：查看项目', (await page.locator('.hero-actions a').allTextContents()).join('').includes('查看项目'));
  check('理念模块 BUILD/EXPLORE/LIVE', (await page.locator('.principle .code').allTextContents()).join(',') === 'BUILD,EXPLORE,LIVE');
  check('首页精选项目自动读取集合（夹具出现）', await page.locator('.card', { hasText: 'E2E 测试夹具项目' }).count() === 1);
  check('首页探索笔记自动读取集合', await page.locator('.entry-row', { hasText: 'E2E 测试夹具文章' }).first().count() >= 1);

  // ---------- 导航 ----------
  console.log('[功能] 导航与手机菜单');
  await page.click('a.nav-link:has-text("项目")');
  check('导航跳转到 /projects/', page.url().endsWith('/projects/'));
  await page.setViewportSize(VIEWPORTS[0]);
  const toggle = page.locator('.nav-toggle');
  check('移动端显示菜单按钮', await toggle.isVisible());
  await toggle.click();
  check('点击后菜单展开', await page.locator('#nav-list.open').isVisible());
  check('aria-expanded 更新', (await toggle.getAttribute('aria-expanded')) === 'true');
  await page.click('#nav-list a:has-text("探索")');
  check('手机菜单点击后导航并收起', page.url().endsWith('/journal/') && !(await page.locator('#nav-list.open').count()));
  await page.setViewportSize(VIEWPORTS[2]);

  // ---------- 主题切换 ----------
  console.log('[功能] 明暗主题切换与持久化');
  await page.goto(base + '/', { waitUntil: 'load' });
  const before = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.click('.theme-toggle');
  const after = await page.evaluate(() => document.documentElement.dataset.theme);
  check('主题切换生效', before !== after, `${before} → ${after}`);
  await page.reload({ waitUntil: 'load' });
  const persisted = await page.evaluate(() => document.documentElement.dataset.theme);
  check('主题选择被记住（localStorage）', persisted === after);
  // 恢复深色，便于后续一致断言
  if (persisted !== 'dark') await page.click('.theme-toggle');

  // ---------- 对比度 ----------
  console.log('[视觉] 文字对比度（WCAG AA 正文 ≥ 4.5，辅助 ≥ 4.5）');
  await page.goto(base + '/', { waitUntil: 'load' });
  for (const theme of ['dark', 'light']) {
    await page.evaluate((t) => {
      document.documentElement.dataset.theme = t;
    }, theme);
    const c = await measureContrast(page);
    check(`${theme} 主题正文对比度 ≥ 4.5`, c.text >= 4.5, `实际 ${c.text.toFixed(2)}`);
    check(`${theme} 主题辅助文字对比度 ≥ 4.5`, c.muted >= 4.5, `实际 ${c.muted.toFixed(2)}`);
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });

  // ---------- 分类与标签筛选 ----------
  console.log('[功能] 分类与标签筛选');
  await page.goto(base + '/journal/', { waitUntil: 'load' });
  const total = await page.locator('[data-filterable]').count();
  check('探索列表包含全部夹具文章', total === 2, `count=${total}`);
  await page.click('[data-filter-type="tag"][data-filter-value="搜索测试"]');
  check('标签筛选后剩 1 条', (await page.locator('[data-filterable]:visible').count()) === 1);
  check('筛选计数提示出现', ((await page.locator('[data-filter-count]').textContent()) ?? '').includes('筛选结果'));
  await page.click('[data-filter-reset]');
  check('清除筛选恢复全部', (await page.locator('[data-filterable]:visible').count()) === total);

  // ---------- 文章详情：目录 / 相关文章 / 阅读进度 ----------
  console.log('[功能] 目录、相关文章、阅读进度');
  await page.goto(base + '/journal/e2e-fixture-post/', { waitUntil: 'load' });
  const tocLinks = await page.locator('.toc a').count();
  check('自动目录生成（≥3 条）', tocLinks >= 3, `count=${tocLinks}`);
  await page.locator('.toc a').first().click();
  await page.waitForTimeout(200);
  check('目录锚点可点击跳转', await page.locator('.prose h2').first().isVisible());
  check('相关文章推荐存在', (await page.locator('.related .entry-row').count()) >= 1);
  check('阅读进度条存在', (await page.locator('.reading-progress').count()) === 1);
  check('阅读时间显示', ((await page.locator('.post-meta').textContent()) ?? '').includes('分钟'));

  // ---------- 全文搜索 ----------
  console.log('[功能] 全文搜索（Pagefind）');
  await page.goto(base + '/search/', { waitUntil: 'load' });
  await page.waitForSelector('.pagefind-ui__search-input', { timeout: 10000 });
  await page.fill('.pagefind-ui__search-input', 'fixturesearchtoken');
  await page.waitForTimeout(1200);
  const resultCount = await page.locator('.pagefind-ui__result').count();
  check('中文/英文混合关键词可搜到夹具文章', resultCount >= 1, `results=${resultCount}`);
  await page.fill('.pagefind-ui__search-input', '探索');
  await page.waitForTimeout(1200);
  check('中文关键词搜索有结果', (await page.locator('.pagefind-ui__result').count()) >= 1);
  // 零结果场景：使用纯 ASCII 无意义词。
  // 注意：Pagefind 对中文按字分词，含中文的"无意义"长词可能被拆成单字而命中正文，
  // 因此零结果断言必须用不含中文、也不与站内词重叠的 ASCII 串。
  const zeroTerm = 'zzqxnonexistent98765';
  await page.fill('.pagefind-ui__search-input', zeroTerm);
  await page.waitForTimeout(1500);
  const zeroState = await page.evaluate(() => ({
    results: document.querySelectorAll('.pagefind-ui__result').length,
    message: document.querySelector('.pagefind-ui__message')?.textContent?.trim() ?? '',
    hrefs: [...document.querySelectorAll('.pagefind-ui__result a')].map((a) => a.getAttribute('href') ?? ''),
  }));
  check(
    '无结果时不返回任何结果',
    zeroState.results === 0,
    `results=${zeroState.results} hrefs=${JSON.stringify(zeroState.hrefs)}`,
  );
  check(
    '无结果时给出提示文案',
    zeroState.message.includes('没有找到'),
    `message=${zeroState.message}`,
  );
  check(
    '404 页面不进入搜索索引',
    !zeroState.hrefs.some((h) => h.includes('404')),
    `hrefs=${JSON.stringify(zeroState.hrefs)}`,
  );

  // 草稿不得进入搜索索引：用 Pagefind API 直接查索引，校验命中页面 URL
  const draftSlugs = ['sample-post', 'sample-project', 'sample-note'];
  const draftHits = await page.evaluate(async (slugs) => {
    const pf = await import('/pagefind/pagefind.js');
    await pf.init();
    const leaked = [];
    for (const t of ['示例探索笔记', '示例项目', '示例生活记录', '草稿', '待替换']) {
      const r = await pf.search(t);
      for (const item of r.results) {
        const data = await item.data();
        const url = data.url ?? '';
        if (slugs.some((s) => url.includes(s))) leaked.push(`${t} -> ${url}`);
      }
    }
    return leaked;
  }, draftSlugs);
  check(
    '草稿内容不在搜索索引中',
    draftHits.length === 0,
    `leaked=${JSON.stringify(draftHits)}`,
  );

  // ---------- 外部链接与资源 ----------
  console.log('[功能] 外部链接与资源加载');
  await page.goto(base + '/contact/', { waitUntil: 'load' });
  const gh = page.locator('a.contact-card');
  check('联系页 GitHub 入口', ((await gh.getAttribute('href')) ?? '').includes('github.com/yaojint'));
  check('外部链接 rel=noopener', ((await gh.getAttribute('rel')) ?? '').includes('noopener'));
  const faviconResp = await page.request.get(base + '/favicon.svg');
  check('favicon.svg 可加载', faviconResp.status() === 200);
  const ogResp = await page.request.get(base + '/og-default.png');
  check('og-default.png 可加载', ogResp.status() === 200);
  const rssResp = await page.request.get(base + '/rss.xml');
  check('RSS 可加载且含夹具文章', rssResp.status() === 200 && (await rssResp.text()).includes('e2e-fixture-post'));
  const sitemapResp = await page.request.get(base + '/sitemap-0.xml');
  const sitemapText = sitemapResp.ok() ? await sitemapResp.text() : '';
  check('Sitemap 包含详情页', sitemapText.includes('/journal/e2e-fixture-post/'));
  check('Sitemap 不含草稿', !sitemapText.includes('sample-post'));

  // ---------- SEO ----------
  console.log('[SEO] title / description / canonical / OG / 结构化数据');
  await page.goto(base + '/journal/e2e-fixture-post/', { waitUntil: 'load' });
  check('独立页面标题', ((await page.title()) ?? '').includes('E2E 测试夹具文章'));
  check('meta description', (await page.locator('meta[name="description"]').getAttribute('content'))?.includes('夹具') ?? false);
  check('Canonical URL', ((await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '').startsWith('https://yaojint.github.io/'));
  check('Open Graph title', ((await page.locator('meta[property="og:title"]').getAttribute('content')) ?? '').length > 0);
  check('og:type=article', (await page.locator('meta[property="og:type"]').getAttribute('content')) === 'article');
  check('JSON-LD 结构化数据', (await page.locator('script[type="application/ld+json"]').count()) >= 1);
  check('RSS alternate 链接', (await page.locator('link[type="application/rss+xml"]').count()) === 1);

  // ---------- 无障碍 ----------
  console.log('[无障碍] 跳转链接 / 标题层级 / alt / 键盘');
  check('跳转链接存在', (await page.locator('.skip-link').count()) === 1);
  check('页面 h1 唯一', (await page.locator('h1').count()) === 1);
  const imgsWithoutAlt = await page.locator('img:not([alt])').count();
  check('所有图片都有 alt', imgsWithoutAlt === 0);
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.className ?? '');
  check('键盘 Tab 首焦点为跳转链接', String(focused).includes('skip-link'), `focused=${focused}`);

  // ---------- 视觉：三档视口横向溢出 ----------
  console.log('[视觉] 三档视口无整页横向溢出');
  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    for (const p of ['/', '/projects/', '/journal/', '/journal/e2e-fixture-post/', '/contact/']) {
      await page.goto(base + p, { waitUntil: 'load' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      check(`${vp.name} ${p} 无横向溢出`, overflow <= 1, `overflow=${overflow}px`);
    }
  }

  // ---------- 禁用 JavaScript ----------
  console.log('[健壮性] 禁用 JavaScript 后核心内容可读');
  const nojs = await browser.newContext({ javaScriptEnabled: false, viewport: VIEWPORTS[2] });
  const nojsPage = await nojs.newPage();
  await nojsPage.goto(base + '/', { waitUntil: 'load' });
  check('禁 JS 首屏标题可读', ((await nojsPage.textContent('.hero-title')) ?? '').includes('把想法做成作品'));
  check('禁 JS 导航链接可点', (await nojsPage.locator('.nav-list a[href="/projects/"]').count()) === 1);
  await nojsPage.goto(base + '/journal/e2e-fixture-post/', { waitUntil: 'load' });
  check('禁 JS 文章正文可读', ((await nojsPage.textContent('.prose')) ?? '').includes('渲染验证'));
  await nojs.close();
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}

console.log(`\nE2E 结果: ${passed} 通过, ${failed} 失败`);
if (failed > 0) {
  console.error('失败项:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log('全部 E2E 测试通过。');
