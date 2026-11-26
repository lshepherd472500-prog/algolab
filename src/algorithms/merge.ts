import type { AlgorithmSpec, Frame, Metrics, SortInput, SortState } from '../core/types';
import { MAX_FRAMES } from './bubble';

/**
 * 归并排序（自顶向下）。
 *
 * 与交换类算法不同，归并是"先拷贝、再写回"，
 * 所以帧的 kind 用 'write' 而不是 'swap'，
 * 计数里的 swaps 实际含义是**移动次数**，UI 上通过 metricLabels 改叫「移动」。
 *
 * 注意：写回过程中数组会短暂出现重复元素（原位置还没被覆盖），
 * 这是这类可视化的固有现象。视图层按槽位渲染，不依赖元素身份。
 */
const pseudocode = [
  'mergeSort(a, lo, hi):',
  '  if lo >= hi: return',
  '  mid ← (lo + hi) / 2',
  '  mergeSort(a, lo, mid)',
  '  mergeSort(a, mid+1, hi)',
  '  merge(a, lo, mid, hi):',
  '    L ← a[lo..mid]; R ← a[mid+1..hi]',
  '    i ← 0; j ← 0; k ← lo',
  '    while i < |L| and j < |R|:',
  '      if L[i] <= R[j]:',
  '        a[k++] ← L[i++]',
  '      else: a[k++] ← R[j++]',
  '    把剩余的一侧搬空',
];

function build(input: SortInput, _seed: number): Frame<SortState>[] {
  const a = input.values.slice();
  const n = a.length;

  const frames: Frame<SortState>[] = [];
  const metrics: Metrics = { compares: 0, swaps: 0, visits: 0 };

  const snapshot = (): SortState => ({ values: a.slice(), fixed: [] });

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
    push(1, 'done', [], '只有一个元素，无需排序', { n });
    return frames;
  }

  push(0, 'visit', [], `初始数组，n = ${n}`, { n, lo: 0, hi: n - 1 });

  let aborted = false;

  const merge = (lo: number, mid: number, hi: number): void => {
    const left = a.slice(lo, mid + 1);
    const right = a.slice(mid + 1, hi + 1);

    push(7, 'pivot', [], `归并 [${lo}, ${mid}] 与 [${mid + 1}, ${hi}]`, { lo, mid, hi, k: lo });

    let i = 0;
    let j = 0;
    let k = lo;

    while (i < left.length && j < right.length) {
      metrics.compares += 1;
      if (!push(9, 'compare', [String(k)], `比较 L=${left[i]} 与 R=${right[j]}`, { lo, mid, hi, i, j, k })) {
        aborted = true;
        return;
      }

      const takeLeft = left[i]! <= right[j]!;
      const value = takeLeft ? left[i++]! : right[j++]!;

      a[k] = value;
      metrics.swaps += 1;
      if (
        !push(takeLeft ? 10 : 11, 'write', [String(k)], `写入 a[${k}] = ${value}`, {
          lo,
          mid,
          hi,
          i,
          j,
          k,
        })
      ) {
        aborted = true;
        return;
      }
      k += 1;
    }

    while (i < left.length) {
      const value = left[i++]!;
      a[k] = value;
      metrics.swaps += 1;
      if (!push(12, 'write', [String(k)], `搬空左侧：a[${k}] = ${value}`, { lo, mid, hi, i, j, k })) {
        aborted = true;
        return;
      }
      k += 1;
    }

    while (j < right.length) {
      const value = right[j++]!;
      a[k] = value;
      metrics.swaps += 1;
      if (!push(12, 'write', [String(k)], `搬空右侧：a[${k}] = ${value}`, { lo, mid, hi, i, j, k })) {
        aborted = true;
        return;
      }
      k += 1;
    }
  };

  const sort = (lo: number, hi: number): void => {
    if (aborted || lo >= hi) return;
    const mid = (lo + hi) >> 1;
    push(2, 'pivot', [], `拆分 [${lo}, ${hi}] → [${lo}, ${mid}] + [${mid + 1}, ${hi}]`, { lo, mid, hi });

    sort(lo, mid);
    sort(mid + 1, hi);
    merge(lo, mid, hi);
  };

  sort(0, n - 1);

  if (!aborted) {
    push(12, 'done', [], `完成：比较 ${metrics.compares} 次，移动 ${metrics.swaps} 次`, { n });
  }

  return frames;
}

export const merge: AlgorithmSpec<SortInput, SortState> = {
  id: 'merge',
  name: '归并排序',
  category: 'sort',
  pseudocode,
  complexity: { time: 'O(n log n)', space: 'O(n)' },
  limits: { maxN: 64 },
  metricLabels: { swaps: '移动' },
  build,
};
