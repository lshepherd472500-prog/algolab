#!/usr/bin/env node
/**
 * 生成 src/data/bench.json —— 三张排序在 6 个规模上的平均比较/交换次数。
 *
 * 为什么要单独跑一遍：详情页和对比台都要这组数，
 * 打开页面时现算（3 个算法 × 6 个规模 × 8 个种子 ≈ 150 次 build）会拖慢首屏，
 * 而且没法保证每个设备算出来的都一样。计数是确定性的，所以可以预生成。
 *
 *   node scripts/gen-bench.mjs
 */
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = resolve(root, 'node_modules/.cache/bench-entry.mjs');
const out = resolve(root, 'src/data/bench.json');

await mkdir(dirname(tmp), { recursive: true });

await build({
  entryPoints: [resolve(root, 'scripts/bench-entry.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node20',
  outfile: tmp,
  logLevel: 'warning',
});

const mod = await import(`${pathToFileURL(tmp).href}?t=${Date.now()}`);
const result = mod.runBench();

await writeFile(out, `${JSON.stringify(result, null, 2)}\n`, 'utf8');

console.log(`[bench] 写入 ${out}`);
console.log(`[bench] 规模 ${result.sizes.join(', ')}；种子数 ${result.seeds.length}`);
for (const [id, s] of Object.entries(result.series)) {
  console.log(`[bench]   ${id.padEnd(7)} compares = ${s.compares.join(', ')}`);
}
