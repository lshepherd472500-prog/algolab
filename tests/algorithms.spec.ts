import { describe, expect, it } from 'vitest';
import { bubble } from '../src/algorithms/bubble';
import { quick } from '../src/algorithms/quick';
import { merge } from '../src/algorithms/merge';
import { mulberry32 } from '../src/core/rng';
import type { AlgorithmSpec, SortInput, SortState } from '../src/core/types';

const N = 64;

const ascending = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const descending = (n: number) => Array.from({ length: n }, (_, i) => n - i);

function randomValues(n: number, seed: number): number[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => 1 + Math.floor(rnd() * 99));
}

const isSorted = (a: number[]): boolean => a.every((v, i) => i === 0 || a[i - 1]! <= v);

const cases: { spec: AlgorithmSpec<SortInput, SortState>; label: string }[] = [
  { spec: bubble, label: '冒泡' },
  { spec: quick, label: '快排' },
  { spec: merge, label: '归并' },
];

for (const { spec, label } of cases) {
  describe(`${label}：共用性质`, () => {
    it('末帧有序且标记 done', () => {
      for (const values of [randomValues(16, 1), ascending(16), descending(16)]) {
        const frames = spec.build({ values }, 1);
        const last = frames[frames.length - 1]!;
        expect(isSorted(last.state.values)).toBe(true);
        expect(last.kind).toBe('done');
      }
    });

    it('每帧长度不变；首帧与末帧的元素集合等于输入', () => {
      const values = [5, 5, 1, 9, 3, 3, 7];
      const frames = spec.build({ values }, 1);
      const expected = [...values].sort((a, b) => a - b);
      for (const frame of frames) {
        expect(frame.state.values).toHaveLength(values.length);
      }
      // 只断言首末帧：归并写回过程中数组会短暂出现重复元素，这是正常的
      expect([...frames[0]!.state.values].sort((a, b) => a - b)).toEqual(expected);
      expect([...frames[frames.length - 1]!.state.values].sort((a, b) => a - b)).toEqual(expected);
    });

    it('marks 都是合法槽位下标', () => {
      const frames = spec.build({ values: randomValues(12, 3) }, 1);
      for (const frame of frames) {
        for (const m of frame.marks) {
          const idx = Number(m);
          expect(Number.isInteger(idx)).toBe(true);
          expect(idx).toBeGreaterThanOrEqual(0);
          expect(idx).toBeLessThan(frame.state.values.length);
        }
      }
    });

    it('伪代码行号合法', () => {
      const frames = spec.build({ values: randomValues(12, 3) }, 1);
      for (const frame of frames) {
        expect(frame.line).toBeGreaterThanOrEqual(0);
        expect(frame.line).toBeLessThan(spec.pseudocode.length);
      }
    });

    it('metrics 单调不减', () => {
      const frames = spec.build({ values: descending(16) }, 1);
      for (let i = 1; i < frames.length; i += 1) {
        const prev = frames[i - 1]!.metrics;
        const cur = frames[i]!.metrics;
        expect(cur.compares).toBeGreaterThanOrEqual(prev.compares);
        expect(cur.swaps).toBeGreaterThanOrEqual(prev.swaps);
      }
    });

    it('同输入同种子 → 帧序列完全一致', () => {
      const values = randomValues(16, 99);
      expect(JSON.stringify(spec.build({ values }, 42))).toBe(
        JSON.stringify(spec.build({ values }, 42)),
      );
    });
  });
}

describe('理论边界对拍', () => {
  it('冒泡 n=64：比较次数恒为 2016，与输入无关', () => {
    for (const values of [ascending(N), descending(N), randomValues(N, 5)]) {
      const frames = bubble.build({ values }, 1);
      expect(frames[frames.length - 1]!.metrics.compares).toBe(2016);
    }
  });

  it('冒泡 n=64：交换次数随输入变化', () => {
    expect(bubble.build({ values: ascending(N) }, 1).at(-1)!.metrics.swaps).toBe(0);
    expect(bubble.build({ values: descending(N) }, 1).at(-1)!.metrics.swaps).toBe(2016);
  });

  it('快排（Lomuto）n=64 已排序：退化到 2016 次比较', () => {
    const frames = quick.build({ values: ascending(N) }, 1);
    expect(frames[frames.length - 1]!.metrics.compares).toBe(2016);
  });

  it('快排 n=64 随机输入：远少于最坏情况', () => {
    const c = quick.build({ values: randomValues(N, 7) }, 7).at(-1)!.metrics.compares;
    expect(c).toBeGreaterThan(200);
    expect(c).toBeLessThan(1000);
  });

  it('归并 n=64：比较次数落在 [192, 321]', () => {
    const lo = merge.build({ values: ascending(N) }, 1).at(-1)!.metrics.compares;
    const hi = merge.build({ values: descending(N) }, 1).at(-1)!.metrics.compares;
    const rnd = merge.build({ values: randomValues(N, 7) }, 7).at(-1)!.metrics.compares;

    expect(lo).toBe(192); // 已排序：每次归并都是单侧连续取数
    expect(hi).toBe(192); // 完全逆序同理
    expect(rnd).toBeGreaterThanOrEqual(192);
    expect(rnd).toBeLessThanOrEqual(321);
  });

  it('归并 n=64 随机输入：比较次数显著少于冒泡', () => {
    const m = merge.build({ values: randomValues(N, 7) }, 7).at(-1)!.metrics.compares;
    const b = bubble.build({ values: randomValues(N, 7) }, 7).at(-1)!.metrics.compares;
    expect(m * 4).toBeLessThan(b);
  });
});
