import { describe, expect, it } from 'vitest';
import { graphAlgorithms, sortAlgorithms } from '../src/algorithms';
import { allMetaIds, getMeta } from '../src/data/meta';

const allAlgos = [...sortAlgorithms, ...graphAlgorithms];

describe('内容层完整性', () => {
  it('每个算法都有详情页内容，内容里没有多余的孤儿条目', () => {
    const algoIds = allAlgos.map((a) => a.id).sort();
    const metaIds = allMetaIds().sort();
    // 双向比对：少一个会露出生硬的兜底页，多一个会指向不存在的算法
    expect(metaIds).toEqual(algoIds);
  });

  for (const algo of allAlgos) {
    it(`${algo.name}：meta 字段完整且行号合法`, () => {
      const meta = getMeta(algo.id);
      expect(meta).not.toBeNull();
      if (!meta) return;

      expect(meta.id).toBe(algo.id);
      expect(meta.summary.length).toBeGreaterThan(10);
      expect(meta.idea.length).toBeGreaterThan(80);
      expect(meta.steps.length).toBeGreaterThanOrEqual(4);
      expect(meta.pitfalls.length).toBeGreaterThanOrEqual(3);
      expect(meta.useCases.length).toBeGreaterThanOrEqual(2);
      expect(meta.complexity.time.best).toBeTruthy();
      expect(meta.complexity.space).toBeTruthy();

      // 步骤的 line 必须指向真实存在的伪代码行，否则点进去跳不到
      for (const step of meta.steps) {
        expect(step.line).toBeGreaterThanOrEqual(0);
        expect(step.line).toBeLessThan(algo.pseudocode.length);
        expect(step.text.length).toBeGreaterThan(6);
      }

      // 相关算法必须真的存在
      for (const id of meta.related) {
        expect(allAlgos.some((a) => a.id === id)).toBe(true);
      }
    });
  }
});
