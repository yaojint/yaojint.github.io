#!/usr/bin/env node
/**
 * 构建产物检查（在正式构建 + Pagefind 索引之后运行）：
 * - 关键页面与资源存在：首页 / 六个主页面 / 404 / RSS / Sitemap / robots / Pagefind
 * - 草稿与测试夹具未进入产物（页面、RSS、Sitemap、搜索索引）
 * - 每个 HTML 都有 <title> 与 meta description
 * - 无泄漏的密钥样式字符串（常见私钥/令牌模式扫描）
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

let errors = 0;
const fail = (msg) => {
  errors += 1;
  console.error(`  ✗ ${msg}`);
};
const ok = (msg) => console.log(`  ✓ ${msg}`);

if (!existsSync(dist)) {
  console.error('dist/ 不存在，请先执行 npm run build');
  process.exit(1);
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

console.log('构建产物检查开始…\n');

// 1. 关键路径存在
const requiredPaths = [
  'index.html',
  'projects/index.html',
  'journal/index.html',
  'life/index.html',
  'about/index.html',
  'contact/index.html',
  'search/index.html',
  '404.html',
  'rss.xml',
  'robots.txt',
  'favicon.svg',
  'og-default.png',
  'pagefind/pagefind-ui.js',
];
for (const p of requiredPaths) {
  if (existsSync(join(dist, p))) ok(`存在: ${p}`);
  else fail(`缺少: ${p}`);
}

// sitemap（@astrojs/sitemap 生成 sitemap-index.xml 或 sitemap-0.xml）
const hasSitemap =
  existsSync(join(dist, 'sitemap-index.xml')) || existsSync(join(dist, 'sitemap-0.xml'));
if (hasSitemap) ok('存在: sitemap');
else fail('缺少 sitemap（sitemap-index.xml / sitemap-0.xml）');

// 2. 全部产物文本扫描
const files = walk(dist);
const textFiles = files.filter((f) => /\.(html|xml|txt|json|js|css)$/.test(f));
const corpus = textFiles.map((f) => ({ f, text: readFileSync(f, 'utf8') }));

// 2a. 草稿与夹具不得进入产物
const FORBIDDEN = ['e2e-fixture', 'sample-project', 'sample-post', 'sample-note', 'fixturesearchtoken'];
for (const token of FORBIDDEN) {
  const hit = corpus.find(({ text }) => text.includes(token));
  if (hit) fail(`产物中发现不应发布的内容标记 "${token}"（${hit.f}）`);
  else ok(`未泄漏: ${token}`);
}

// 2b. 常见密钥模式扫描
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /ghp_[A-Za-z0-9]{30,}/,
  /github_pat_[A-Za-z0-9_]{30,}/,
  /sk-[A-Za-z0-9]{30,}/,
  /AKIA[0-9A-Z]{16}/,
];
for (const re of SECRET_PATTERNS) {
  const hit = corpus.find(({ text }) => re.test(text));
  if (hit) fail(`产物中发现疑似密钥（${re.source}）于 ${hit.f}`);
}
ok('密钥模式扫描完成');

// 2c. 每个 HTML 都有 title 与 description
const htmlFiles = corpus.filter(({ f }) => f.endsWith('.html'));
for (const { f, text } of htmlFiles) {
  if (!/<title>[^<]+<\/title>/.test(text)) fail(`HTML 缺少 <title>: ${f}`);
  if (!/<meta name="description" content="[^"]+"/.test(text))
    fail(`HTML 缺少 meta description: ${f}`);
}
ok(`title / description 检查完成（${htmlFiles.length} 个 HTML）`);

// 2d. Pagefind 索引文件存在
if (!files.some((f) => f.includes('pagefind') && f.endsWith('.pf_index'))) {
  fail('Pagefind 索引文件（*.pf_index）未生成');
} else {
  ok('Pagefind 索引已生成');
}

console.log(`\n产物统计: ${files.length} 个文件, ${htmlFiles.length} 个 HTML`);
if (errors > 0) {
  console.error(`\n构建产物检查失败：${errors} 个问题。`);
  process.exit(1);
}
console.log('\n构建产物检查通过。');
