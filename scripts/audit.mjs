#!/usr/bin/env node
/**
 * 静态一致性检查：
 *  1. TSX 里用到的 class 在 CSS 里有没有定义
 *  2. CSS 里定义的 class 还有没有地方用（死样式）
 *  3. 每种 FrameKind 对应的 .dot-* 是否存在
 *  4. 源码里的 #/ 链接是否都能被 App 路由接住
 *
 * 只做静态扫描，运行时行为靠浏览器冒烟测试。
 *
 *   node scripts/audit.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(process.cwd());

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

const srcFiles = walk(join(root, 'src')).filter((f) => /\.(tsx|ts)$/.test(f));
const css = readFileSync(join(root, 'src/styles/base.css'), 'utf8') +
  readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');

/* ── 1. 收集 TSX 里的 class ───────────────── */

const used = new Map(); // class -> [files]
const dynamicPrefixes = new Set();

function add(cls, file) {
  if (!cls) return;
  if (!used.has(cls)) used.set(cls, new Set());
  used.get(cls).add(relative(root, file));
}

for (const file of srcFiles) {
  const text = readFileSync(file, 'utf8');

  // className="a b c"
  for (const m of text.matchAll(/className="([^"]*)"/g)) {
    m[1].split(/\s+/).filter(Boolean).forEach((c) => add(c, file));
  }

  // className={`a b ${x}`} —— 取模板里的静态片段
  for (const m of text.matchAll(/className=\{`([^`]*)`\}/g)) {
    const raw = m[1];
    // 反引号里的 ${...} 视为动态，记录前缀
    for (const t of raw.matchAll(/([a-zA-Z][\w-]*-)\$\{/g)) dynamicPrefixes.add(t[1]);
    raw
      .replace(/\$\{[^}]*\}/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .forEach((c) => add(c, file));
  }

  // className={cond ? 'a' : 'b'} / className={x ? "a" : "b"} / className={expr && 'a'}
  for (const m of text.matchAll(/className=\{([^}]*)\}/g)) {
    for (const q of m[1].matchAll(/['"]([^'"]+)['"]/g)) {
      q[1].split(/\s+/).filter(Boolean).forEach((c) => add(c, file));
    }
  }
}

/* ── 2. 收集 CSS 里的 class ───────────────── */

const cssNoComment = css.replace(/\/\*[\s\S]*?\*\//g, '');
const defined = new Set();
for (const m of cssNoComment.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)) defined.add(m[1]);

/* ── 3. FrameKind → .dot-* ───────────────── */

const typeSrc = readFileSync(join(root, 'src/core/types.ts'), 'utf8');
const kindBlock = typeSrc.match(/export type FrameKind =([\s\S]*?);/);
const kinds = kindBlock
  ? [...kindBlock[1].matchAll(/'([a-z]+)'/g)].map((m) => m[1])
  : [];

/* ── 4. 源码里的 #/ 链接 ──────────────────── */

const links = new Set();
for (const file of walk(join(root, 'src'))) {
  if (!/\.tsx?$/.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/['"`]#\/([a-zA-Z0-9/_:-]*)/g)) links.add('#/' + m[1]);
}

/* ── 报告 ─────────────────────────────────── */

const missing = [...used.keys()].filter((c) => !defined.has(c)).sort();
const unused = [...defined]
  .filter((c) => !used.has(c))
  .filter((c) => ![...dynamicPrefixes].some((p) => c.startsWith(p)))
  .sort();

const missingDots = kinds.filter((k) => !defined.has(`dot-${k}`));

console.log('=== 1. 用了但 CSS 没定义 ===');
console.log(missing.length ? missing.map((c) => `  ${c}  (${[...used.get(c)].join(', ')})`).join('\n') : '  无');

console.log('\n=== 2. CSS 定义了但没人用（死样式） ===');
console.log(unused.length ? unused.map((c) => `  .${c}`).join('\n') : '  无');

console.log('\n=== 3. FrameKind 对应的 .dot-* ===');
console.log(
  kinds.length
    ? kinds.map((k) => `  .dot-${k}  ${defined.has(`dot-${k}`) ? '✓' : '✗ 缺失'}`).join('\n')
    : '  未能解析 FrameKind',
);

console.log('\n=== 4. 源码里的 #/ 链接 ===');
const known = (h) => {
  const p = h.replace(/^#\//, '').split('/')[0].split('?')[0];
  return ['', 'lab', 'a', 'compare', 'ref'].includes(p);
};
for (const l of [...links].sort()) {
  console.log(`  ${known(l) ? '✓' : '✗'} ${l}`);
}

const bad = [...links].filter((l) => !known(l));
if (bad.length) console.log(`\n!! ${bad.length} 条链接没有对应路由`);
