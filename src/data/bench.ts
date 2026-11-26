import raw from './bench.json';

export interface BenchSeries {
  compares: number[];
  swaps: number[];
}

export interface BenchData {
  generatedAt: string;
  sizes: number[];
  seeds: number[];
  series: Record<string, BenchSeries>;
}

/** 由 scripts/gen-bench.mjs 预生成，勿手改 */
export const bench = raw as BenchData;

/** 取某个规模上的均值；没有该规模返回 null */
export function benchAt(algoId: string, size: number): BenchSeries | null {
  const idx = bench.sizes.indexOf(size);
  if (idx < 0) return null;
  const s = bench.series[algoId];
  if (!s) return null;
  return { compares: [s.compares[idx]!], swaps: [s.swaps[idx]!] };
}

export const CURVE_COLORS: Record<string, string> = {
  bubble: '#FF5A4C',
  quick: '#4C8DFF',
  merge: '#35D07F',
};
