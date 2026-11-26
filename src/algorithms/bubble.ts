import type { AlgorithmSpec, Frame, Metrics, SortInput, SortState } from '../core/types';

/** 帧数硬上限（PLAN §4） */
export const MAX_FRAMES = 20000;

/**
 * 冒泡排序（标准版，**无提前退出**）。
 *
 * 这种写法保证比较次数恒为 n(n-1)/2，与输入无关 ——
 * 这正是 counts 测试能拿 2016 当断言的依据。
 * 加了提前退出优化就没有这个性质了，别顺手"优化"。
 */
const pseudocode = [
  'for i ← 0 to n-2',
  '  for j ← 0 to n-2-i',
  '    if a[j] > a[j+1]',
  '      swap(a[j], a[j+1])',
  '  // a[n-1-i] 已归位',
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
    push(4, 'done', [], '只有一个元素，无需排序', { n, 已就位: 1 });
    return frames;
  }

  push(0, 'visit', [], `初始数组，n = ${n}`, { n, i: 0, j: 0, 已就位: 0 });

  outer: for (let i = 0; i < n - 1; i += 1) {
    if (!push(0, 'pivot', [], `第 ${i + 1} 轮开始`, { n, i, j: 0, 已就位: fixed.length })) break;

    for (let j = 0; j < n - 1 - i; j += 1) {
      metrics.compares += 1;

      const ok = push(
        2,
        'compare',
        [String(j), String(j + 1)],
        `比较 a[${j}]=${a[j]} 与 a[${j + 1}]=${a[j + 1]}`,
        { n, i, j, 已就位: fixed.length },
      );
      if (!ok) break outer;

      if (a[j]! > a[j + 1]!) {
        const left = a[j]!;
        const right = a[j + 1]!;
        a[j] = right;
        a[j + 1] = left;
        metrics.swaps += 1;

        const swapped = push(3, 'swap', [String(j), String(j + 1)], `${left} > ${right}，交换`, {
          n,
          i,
          j,
          已就位: fixed.length,
        });
        if (!swapped) break outer;
      }
    }

    fixed.push(n - 1 - i);
    if (
      !push(4, 'pivot', [String(n - 1 - i)], `a[${n - 1 - i}] = ${a[n - 1 - i]} 已归位`, {
        n,
        i,
        j: n - 2 - i,
        已就位: fixed.length,
      })
    ) {
      break;
    }
  }

  if (fixed.length < n) fixed.push(0);

  push(4, 'done', [], `完成：${n - 1} 轮，比较 ${metrics.compares} 次，交换 ${metrics.swaps} 次`, {
    n,
    i: n - 1,
    j: 0,
    已就位: n,
  });

  return frames;
}

export const bubble: AlgorithmSpec<SortInput, SortState> = {
  id: 'bubble',
  name: '冒泡排序',
  category: 'sort',
  pseudocode,
  complexity: { time: 'O(n²)', space: 'O(1)' },
  limits: { maxN: 64 },
  build,
};
