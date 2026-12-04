#!/usr/bin/env node
/**
 * 内容校验脚本（不依赖 Astro，直接检查 Markdown frontmatter）：
 * - slug（文件名）必须是稳定的小写英文 slug
 * - 必填字段：title / description / date / category / draft / publishApproved / featured
 * - date 可解析且不是未来日期（允许当天）
 * - category 必须在对应集合的枚举内
 * - 设置 cover 时必须填写 coverAlt
 * - 链接字段必须是 http(s)
 * - draft=true 或 publishApproved=false 的内容会在报告中列出（提示其不会发布）
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const contentDir = join(root, 'src', 'content');

const COLLECTIONS = {
  projects: ['科研探索', '工程实践', '开源项目', '个人创作'],
  journal: ['AI 与技术', '科研笔记', '数字生活', '职业与成长'],
  life: ['生活观察', '读书笔记', '学习记录', '旅行与日常'],
};

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const REQUIRED = ['title', 'description', 'date', 'category', 'draft', 'publishApproved', 'featured'];

let errors = 0;
let warnings = 0;
const drafts = [];

function fail(file, msg) {
  errors += 1;
  console.error(`  ✗ [${file}] ${msg}`);
}

function warn(file, msg) {
  warnings += 1;
  console.warn(`  ! [${file}] ${msg}`);
}

/** 解析扁平 frontmatter（支持字符串、布尔、内联数组、日期）。 */
function parseFrontmatter(raw, file) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!match) {
    fail(file, '缺少 frontmatter 块（--- 包裹）');
    return null;
  }
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const kv = /^([A-Za-z][\w]*)\s*:\s*(.*)$/.exec(trimmed);
    if (!kv) {
      // 允许块级数组的列表项行（- item），跳过
      if (trimmed.startsWith('- ')) continue;
      fail(file, `无法解析的 frontmatter 行: ${trimmed}`);
      continue;
    }
    const [, key, valueRaw] = kv;
    const value = valueRaw.trim();
    if (value === 'true') data[key] = true;
    else if (value === 'false') data[key] = false;
    else if (/^\[.*\]$/.test(value))
      data[key] = value
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    else data[key] = value.replace(/^["']|["']$/g, '');
  }
  return data;
}

console.log('内容校验开始…\n');

for (const [collection, categories] of Object.entries(COLLECTIONS)) {
  const dir = join(contentDir, collection);
  if (!existsSync(dir)) {
    warn(collection, `集合目录不存在: src/content/${collection}/`);
    continue;
  }
  const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
  console.log(`集合 ${collection}: ${files.length} 个文件`);

  for (const file of files) {
    const full = join(dir, file);
    const slug = basename(file, '.md');
    const raw = readFileSync(full, 'utf8');

    // slug 规则
    if (!SLUG_RE.test(slug)) {
      fail(file, `slug "${slug}" 不符合小写英文规则（^[a-z0-9]+(-[a-z0-9]+)*$）`);
    }

    const data = parseFrontmatter(raw, `${collection}/${file}`);
    if (!data) continue;

    // 必填字段
    for (const field of REQUIRED) {
      if (!(field in data)) fail(file, `缺少必填字段: ${field}`);
    }

    // 日期
    if (data.date) {
      const d = new Date(data.date);
      if (Number.isNaN(d.getTime())) {
        fail(file, `date 无法解析: "${data.date}"`);
      } else if (d.getTime() > Date.now() + 24 * 3600 * 1000) {
        fail(file, `date 是未来日期: ${data.date}`);
      }
    }

    // 分类枚举
    if (data.category && !categories.includes(data.category)) {
      fail(
        file,
        `category "${data.category}" 不在 ${collection} 的枚举内: ${categories.join(' / ')}`,
      );
    }

    // 布尔字段类型
    for (const b of ['draft', 'publishApproved', 'featured']) {
      if (b in data && typeof data[b] !== 'boolean') {
        fail(file, `字段 ${b} 必须是布尔值 true/false`);
      }
    }

    // 封面与替代文本
    if (data.cover && !data.coverAlt) {
      fail(file, '设置了 cover 时必须填写 coverAlt');
    }

    // 链接字段
    for (const linkField of ['repoUrl', 'demoUrl']) {
      if (data[linkField] && !/^https?:\/\//.test(data[linkField])) {
        fail(file, `${linkField} 必须是 http(s) 链接: ${data[linkField]}`);
      }
    }

    // 发布状态统计
    const willPublish = data.draft === false && data.publishApproved === true;
    if (!willPublish) {
      drafts.push(`${collection}/${slug}`);
    }
    if (data.fixture === true && willPublish) {
      warn(file, '这是测试夹具（fixture=true），仅会出现在 E2E 测试构建中');
    }
  }
}

console.log(`\n未发布条目（草稿或未批准，共 ${drafts.length} 个，不会出现在构建产物中）:`);
for (const d of drafts) console.log(`  - ${d}`);

console.log(`\n校验结果: ${errors} 个错误, ${warnings} 个提示`);
if (errors > 0) {
  console.error('内容校验失败。');
  process.exit(1);
}
console.log('内容校验通过。');
