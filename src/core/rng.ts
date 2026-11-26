/**
 * mulberry32 —— 32 位 seed 的确定性伪随机数发生器。
 *
 * 为什么不用 Math.random：帧序列必须可复现，否则
 * "URL 分享到第 137 帧" 在别人机器上就是另一帧。
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 生成 [1, max] 区间的整数序列，用于排序的初始数组。 */
export function randomValues(n: number, seed: number, max = 99): number[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, () => 1 + Math.floor(rnd() * max));
}

/** 生成一个随便的 32 位种子（只在 UI 层调用，不进入 build()）。 */
export function freshSeed(): number {
  return (Math.random() * 0xffffffff) >>> 0;
}
