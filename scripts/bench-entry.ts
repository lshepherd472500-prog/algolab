import { sortAlgorithms } from '../src/algorithms';
import { randomValues } from '../src/core/rng';

/**
 * 计数基准：对每个规模跑多组随机输入，取比较次数的均值。
 *
 * 这里只用确定性计数，不测时间——耗时依赖机器，没法预生成。
 * 详见 PLAN §9。
 */
export interface BenchResult {
  generatedAt: string;
  sizes: number[];
  seeds: number[];
  series: Record<string, { compares: number[]; swaps: number[] }>;
}

export const SIZES = [8, 16, 24, 32, 48, 64];
export const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

export function runBench(): BenchResult {
  const series: BenchResult['series'] = {};

  for (const algo of sortAlgorithms) {
    const compares: number[] = [];
    const swaps: number[] = [];

    for (const n of SIZES) {
      let sumC = 0;
      let sumS = 0;
      for (const seed of SEEDS) {
        const values = randomValues(n, seed * 7919 + n);
        const frames = algo.build({ values }, seed);
        const last = frames[frames.length - 1]!;
        sumC += last.metrics.compares;
        sumS += last.metrics.swaps;
      }
      compares.push(Math.round(sumC / SEEDS.length));
      swaps.push(Math.round(sumS / SEEDS.length));
    }

    series[algo.id] = { compares, swaps };
  }

  return {
    generatedAt: new Date().toISOString(),
    sizes: SIZES,
    seeds: SEEDS,
    series,
  };
}
