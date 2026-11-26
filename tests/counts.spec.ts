import { describe, expect, it } from 'vitest';
import { bubble } from '../src/algorithms/bubble';

const isSorted = (a: number[]): boolean => a.every((v, i) => i === 0 || a[i - 1]! <= v);

describe('冒泡排序帧生成器', () => {
  it('n=8 比较次数 = 28 = n(n-1)/2', () => {
    const frames = bubble.build({ values: [5, 3, 8, 1, 9, 2, 7, 4] }, 1);
    expect(frames.at(-1)!.metrics.compares).toBe(28);
  });

  it('n=64 比较次数恒为 2016，与输入无关', () => {
    // 这是"无提前退出"版本的性质，换实现就会失效
    const ascending = Array.from({ length: 64 }, (_, i) => i + 1);
    const descending = Array.from({ length: 64 }, (_, i) => 64 - i);
    for (const values of [ascending, descending, [...ascending].reverse()]) {
      expect(bubble.build({ values }, 1).at(-1)!.metrics.compares).toBe(2016);
    }
  });

  it('末帧一定已排好序且标记 done', () => {
    for (const values of [
      Array.from({ length: 16 }, (_, i) => i + 1),
      Array.from({ length: 16 }, (_, i) => 16 - i),
      [9, 1, 8, 2, 7, 3, 6, 4, 5],
    ]) {
      const last = bubble.build({ values }, 1).at(-1)!;
      expect(isSorted(last.state.values)).toBe(true);
      expect(last.kind).toBe('done');
    }
  });

  it('每帧都是长度不变的完整快照，且值集合与输入一致', () => {
    const values = [4, 4, 2, 9, 1];
    const frames = bubble.build({ values }, 1);
    const expected = [...values].sort((a, b) => a - b);
    for (const frame of frames) {
      expect(frame.state.values).toHaveLength(values.length);
      expect([...frame.state.values].sort((a, b) => a - b)).toEqual(expected);
    }
  });

  it('快照互不共享：改末帧不影响前面', () => {
    const frames = bubble.build({ values: [3, 1, 2] }, 1);
    const first = frames[0]!.state.values;
    const last = frames.at(-1)!.state.values;
    expect(first).not.toBe(last);
    expect(first).toEqual([3, 1, 2]);
  });

  it('marks 始终是合法的槽位下标', () => {
    const frames = bubble.build({ values: [5, 3, 1, 4, 2] }, 1);
    for (const frame of frames) {
      for (const m of frame.marks) {
        const idx = Number(m);
        expect(Number.isInteger(idx)).toBe(true);
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThan(frame.state.values.length);
      }
    }
  });

  it('伪代码行号都在有效范围内', () => {
    const frames = bubble.build({ values: [4, 3, 2, 1, 5, 6, 7, 8, 9, 0] }, 1);
    for (const frame of frames) {
      expect(frame.line).toBeGreaterThanOrEqual(0);
      expect(frame.line).toBeLessThan(bubble.pseudocode.length);
    }
  });

  it('相同输入 + 相同种子，帧序列完全一致（可分享的前提）', () => {
    const values = [9, 8, 7, 6, 5, 4, 3, 2, 1];
    expect(JSON.stringify(bubble.build({ values }, 42))).toBe(
      JSON.stringify(bubble.build({ values }, 42)),
    );
  });
});
