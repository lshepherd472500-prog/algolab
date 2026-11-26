import { randomValues } from './rng';

export const MAX_N = 64;
export const MIN_N = 8;

export type InputSpec =
  | { kind: 'random'; n: number; seed: number }
  | { kind: 'custom'; values: number[] };

export function resolveValues(spec: InputSpec): number[] {
  return spec.kind === 'random' ? randomValues(spec.n, spec.seed) : spec.values;
}

/**
 * 解析 URL 里的输入定义。
 * 只认 `in`（自定义）或 `n` + `seed`（可复现随机），
 * 非法就返回 null，由调用方回落到默认值 —— 不抛错、不白屏。
 */
export function parseInput(query: URLSearchParams): InputSpec | null {
  const rawIn = query.get('in');
  if (rawIn) {
    const values = rawIn.split(',').map((s) => Number(s.trim()));
    const ok =
      values.length >= 2 &&
      values.length <= MAX_N &&
      values.every((v) => Number.isFinite(v) && v >= 0 && v <= 999);
    return ok ? { kind: 'custom', values } : null;
  }

  const rawN = query.get('n');
  if (rawN === null) return null;

  const n = Number(rawN);
  if (!Number.isFinite(n) || n < MIN_N || n > MAX_N) return null;

  const seed = Number(query.get('seed'));
  return {
    kind: 'random',
    n: Math.trunc(n),
    seed: Number.isFinite(seed) ? seed >>> 0 : 1,
  };
}

export function encodeInput(spec: InputSpec): string {
  return spec.kind === 'custom'
    ? `in=${spec.values.join(',')}`
    : `n=${spec.n}&seed=${spec.seed}`;
}

/** 帧号；非法或越界返回 null，交给 player.seek 去收敛 */
export function parseFrame(query: URLSearchParams): number | null {
  const raw = query.get('f');
  if (raw === null) return null;
  const f = Number(raw);
  return Number.isFinite(f) && f >= 0 ? Math.trunc(f) : null;
}

/** 当前状态的分享链接（含帧号） */
export function buildShareUrl(algoId: string, spec: InputSpec, frame: number): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/lab/${algoId}?${encodeInput(spec)}&f=${frame}`;
}
