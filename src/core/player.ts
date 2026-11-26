import type { Frame } from './types';

export type PlayerState = 'idle' | 'ready' | 'playing' | 'paused' | 'finished';

export interface PlayerOptions {
  /** 1x 速度下每帧停留的毫秒数 */
  frameMs?: number;
}

/**
 * 播放器：一个不依赖 React 的纯 class。
 *
 * 设计要点（见 PLAN §5）：
 *  - index 是唯一真相，单步后退就是 index--，不需要反向算法
 *  - 用时间累加器推进，保证 60Hz / 120Hz 设备速度一致
 *  - tick(dt) 是纯方法，可以在 vitest 里直接调，不用等真实时间
 */
export class Player<S> {
  readonly frameMs: number;

  private list: Frame<S>[] = [];
  private _index = 0;
  private _speed = 1;
  private _state: PlayerState = 'idle';
  private _version = 0;

  private acc = 0;
  private last = 0;
  private raf: number | null = null;
  private listeners = new Set<() => void>();

  constructor(opts: PlayerOptions = {}) {
    this.frameMs = opts.frameMs ?? 120;
  }

  /* ── 只读视图 ─────────────────────────────── */

  get version(): number {
    return this._version;
  }
  get state(): PlayerState {
    return this._state;
  }
  get speed(): number {
    return this._speed;
  }
  get index(): number {
    return this._index;
  }
  get total(): number {
    return this.list.length;
  }
  get frames(): readonly Frame<S>[] {
    return this.list;
  }
  get frame(): Frame<S> | null {
    return this.list[this._index] ?? null;
  }
  get progress(): number {
    return this.list.length <= 1 ? 0 : this._index / (this.list.length - 1);
  }
  get isPlaying(): boolean {
    return this._state === 'playing';
  }

  /** 找到某条伪代码行首次出现的帧号；找不到返回 -1 */
  indexOfLine(line: number): number {
    return this.list.findIndex((f) => f.line === line);
  }

  /* ── 订阅（配 useSyncExternalStore） ───────── */

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = (): number => this._version;

  /* ── 命令 ─────────────────────────────────── */

  load(frames: Frame<S>[]): void {
    this.stopLoop();
    this.list = frames;
    this._index = 0;
    this.acc = 0;
    this._state = frames.length > 0 ? 'ready' : 'idle';
    this.bump();
  }

  play(): void {
    if (this.list.length === 0) return;
    if (this._index >= this.list.length - 1) this._index = 0; // 从头重播
    this._state = 'playing';
    this.acc = 0;
    this.last = 0;
    this.startLoop();
    this.bump();
  }

  pause(): void {
    if (this._state !== 'playing') return;
    this._state = 'paused';
    this.stopLoop();
    this.bump();
  }

  toggle(): void {
    if (this._state === 'playing') this.pause();
    else this.play();
  }

  /** 单步：前进或后退一帧，并强制暂停 */
  step(delta: 1 | -1): void {
    if (this.list.length === 0) return;
    this.stopLoop();
    this._state = 'paused';
    this._index = clamp(this._index + delta, 0, this.list.length - 1);
    this.acc = 0;
    this.syncEnd();
    this.bump();
  }

  /** 跳到指定帧（进度条 / URL 的 f 参数 / 详情页的步骤跳转） */
  seek(index: number): void {
    if (this.list.length === 0) return;
    this.stopLoop();
    this._index = clamp(Math.trunc(index), 0, this.list.length - 1);
    this.acc = 0;
    if (this._state === 'playing') this._state = 'paused';
    this.syncEnd();
    this.bump();
  }

  setSpeed(speed: number): void {
    this._speed = speed;
    this.acc = 0;
    this.bump();
  }

  /** 回到第 0 帧并暂停 */
  reset(): void {
    this.stopLoop();
    this._state = this.list.length > 0 ? 'ready' : 'idle';
    this._index = 0;
    this.acc = 0;
    this.bump();
  }

  /**
   * 推进时间。返回本次前进的帧数。
   * 单帧耗时 = frameMs / speed；dt 超过 250ms 会被截断，
   * 避免切后台回来后一次跳几百帧。
   */
  tick(dtMs: number): number {
    if (this._state !== 'playing' || this.list.length === 0) return 0;

    const duration = this.frameMs / this._speed;
    this.acc += Math.min(dtMs, 250);

    let advanced = 0;
    const last = this.list.length - 1;
    while (this.acc >= duration && this._index < last) {
      this._index += 1;
      this.acc -= duration;
      advanced += 1;
    }

    this.syncEnd();
    if (advanced > 0 || this._state !== 'playing') this.bump();
    return advanced;
  }

  destroy(): void {
    this.stopLoop();
    this.listeners.clear();
  }

  /* ── 内部 ─────────────────────────────────── */

  private syncEnd(): void {
    if (this.list.length === 0) {
      this._state = 'idle';
      return;
    }
    const atEnd = this._index >= this.list.length - 1;
    if (atEnd && (this._state === 'playing' || this._state === 'paused')) {
      this._state = 'finished';
    } else if (!atEnd && this._state === 'finished') {
      this._state = 'paused';
    }
  }

  private startLoop(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    if (this.raf !== null) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.loop);
  }

  private stopLoop(): void {
    if (this.raf !== null && typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(this.raf);
    }
    this.raf = null;
    this.last = 0;
  }

  private loop = (now: number): void => {
    this.raf = null;
    if (this._state !== 'playing') return;
    const dt = this.last === 0 ? 0 : now - this.last;
    this.last = now;
    this.tick(dt);
    if (this._state === 'playing') {
      this.raf = requestAnimationFrame(this.loop);
    } else {
      this.stopLoop();
    }
  };

  private bump(): void {
    this._version += 1;
    for (const fn of [...this.listeners]) fn();
  }
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}
