import type { AlgorithmSpec, Frame, Metrics, SortInput, SortState } from '../core/types';
import { MAX_FRAMES } from './bubble';

/**
 * 快速排序（Lomuto 分区，枢轴取末元素）。
 *
 * 选 Lomuto 而不是 Hoare：分区过程只有一个游标 i 在动，帧序列更好读。
 * 代价是最坏情况退化到 O(n²) —— 对"有序输入"恰好能给出 2016 次比较，
 * 正好拿来当 counts 测试的断言。
 */
const pseudocode = [
  'quickSort(a, lo, hi):',
  '  if lo >= hi: return',
  '  p ← partition(a, lo, hi)',
  '  quickSort(a, lo, p-1)',
  '  quickSort(a, p+1, hi)',
  'partition(a, lo, hi):',
  '  pivot ← a[hi]',
  '  i ← lo',
  '  for j ← lo to hi-1:',
  '    if a[j] < pivot:',
  '      swap(a[i], a[j]); i++',
  '  swap(a[i], a[hi])',
  '  return i',
];

function build(input: SortInput, _seed: number): Frame<SortState>[] {
  const a = input.values.slice();
  const n = a.length;

  const frames: Frame<SortState>[] = [];
  const metrics: Metrics = { compares: 0, swaps: 0, visits: 0 };
  const fixed: number[] = [];

  const snapshot = (): SortState => ({ values: a.slice(), fixed: fixed.slice() });

  const push = (
    line: number,
    kind: Frame<SortState>['kind'],
    marks: string[],
    note: string,
    vars: Frame<SortState>['vars'],
  ): boolean => {
    if (frames.length >= MAX_FRAMES) return false;
    frames.push({ line, kind, marks, note, vars, metrics: { ...metrics }, state: snapshot() });
    return true;
  };

  if (n === 0) return [];
  if (n === 1) {
    fixed.push(0);
    push(1, 'done', [], '只有一个元素，无需排序', { n, 已就位: 1 });
    return frames;
  }

  push(0, 'visit', [], `初始数组，n = ${n}`, { n, lo: 0, hi: n - 1, 已就位: 0 });

  let aborted = false;

  const partition = (lo: number, hi: number): number => {
    const pivot = a[hi]!;
    push(6, 'pivot', [String(hi)], `pivot = a[${hi}] = ${pivot}`, {
      lo,
      hi,
      i: lo,
      j: lo,
      pivot,
    });

    let i = lo;
    for (let j = lo; j < hi; j += 1) {
      metrics.compares += 1;
      if (
        !push(9, 'compare', [String(j), String(hi)], `比较 a[${j}]=${a[j]} 与 pivot ${pivot}`, {
          lo,
          hi,
          i,
          j,
          pivot,
        })
      ) {
        aborted = true;
        return i;
      }

      if (a[j]! < pivot) {
        if (i !== j) {
          const tmp = a[i]!;
          a[i] = a[j]!;
          a[j] = tmp;
          metrics.swaps += 1;
          if (
            !push(10, 'swap', [String(i), String(j)], `把 ${a[i]} 换到左区 a[${i}]`, {
              lo,
              hi,
              i,
              j,
              pivot,
            })
          ) {
            aborted = true;
            return i;
          }
        }
        i += 1;
      }
    }

    if (i !== hi) {
      const tmp = a[i]!;
      a[i] = pivot;
      a[hi] = tmp;
      metrics.swaps += 1;
      push(11, 'swap', [String(i), String(hi)], `pivot ${pivot} 就位 a[${i}]`, {
        lo,
        hi,
        i,
        pivot,
      });
    }

    fixed.push(i);
    push(12, 'pivot', [String(i)], `a[${i}] = ${pivot} 已就位`, {
      lo,
      hi,
      i,
      pivot,
      已就位: fixed.length,
    });

    return i;
  };

  const sort = (lo: number, hi: number): void => {
    if (aborted || lo >= hi) return;
    push(0, 'pivot', [], `处理区间 [${lo}, ${hi}]`, { lo, hi, 已就位: fixed.length });

    const p = partition(lo, hi);
    if (aborted) return;

    push(3, 'pivot', [], `递归左半 [${lo}, ${p - 1}]`, { lo, hi: p - 1, 已就位: fixed.length });
    sort(lo, p - 1);

    push(4, 'pivot', [], `递归右半 [${p + 1}, ${hi}]`, { lo: p + 1, hi, 已就位: fixed.length });
    sort(p + 1, hi);
  };

  sort(0, n - 1);

  if (!aborted) {
    fixed.length = 0;
    for (let i = 0; i < n; i += 1) fixed.push(i);
    push(1, 'done', [], `完成：比较 ${metrics.compares} 次，交换 ${metrics.swaps} 次`, {
      n,
      已就位: n,
    });
  }

  return frames;
}

export const quick: AlgorithmSpec<SortInput, SortState> = {
  id: 'quick',
  name: '快速排序',
  category: 'sort',
  pseudocode,
  complexity: { time: 'O(n log n) 平均 / O(n²) 最坏', space: 'O(log n)' },
  limits: { maxN: 64 },
  build,
};
