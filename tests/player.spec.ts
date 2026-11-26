import { describe, expect, it } from 'vitest';
import { Player } from '../src/core/player';
import type { Frame } from '../src/core/types';

function makeFrames(n: number): Frame<{ i: number }>[] {
  return Array.from({ length: n }, (_, i) => ({
    line: 0,
    state: { i },
    marks: [],
    note: `frame ${i}`,
    kind: 'compare' as const,
    metrics: { compares: 0, swaps: 0, visits: 0 },
    vars: { i },
  }));
}

describe('Player 状态机', () => {
  it('load 之后是 ready，停在第一帧', () => {
    const p = new Player<{ i: number }>();
    p.load(makeFrames(5));
    expect(p.state).toBe('ready');
    expect(p.index).toBe(0);
    expect(p.total).toBe(5);
    expect(p.frame?.state.i).toBe(0);
  });

  it('空帧序列回到 idle', () => {
    const p = new Player<{ i: number }>();
    p.load([]);
    expect(p.state).toBe('idle');
    expect(p.frame).toBeNull();
  });

  it('单步前进与后退', () => {
    const p = new Player<{ i: number }>();
    p.load(makeFrames(10));
    p.step(1);
    p.step(1);
    expect(p.index).toBe(2);
    expect(p.state).toBe('paused');
    p.step(-1);
    expect(p.index).toBe(1);
  });

  it('第 0 帧再后退不会越界', () => {
    const p = new Player<{ i: number }>();
    p.load(makeFrames(10));
    p.step(-1);
    p.step(-1);
    expect(p.index).toBe(0);
  });

  it('seek 会自动收敛到合法范围', () => {
    const p = new Player<{ i: number }>();
    p.load(makeFrames(10));
    p.seek(999);
    expect(p.index).toBe(9);
    p.seek(-5);
    expect(p.index).toBe(0);
    p.seek(4.7);
    expect(p.index).toBe(4);
  });

  it('播放时按 frameMs 推进', () => {
    const p = new Player<{ i: number }>({ frameMs: 120 });
    p.load(makeFrames(10));
    p.play();
    expect(p.state).toBe('playing');
    expect(p.tick(120)).toBe(1);
    expect(p.index).toBe(1);
  });

  it('剩余时间会累加到下一帧，不丢', () => {
    const p = new Player<{ i: number }>({ frameMs: 120 });
    p.load(makeFrames(10));
    p.play();
    expect(p.tick(240)).toBe(2);
    expect(p.index).toBe(2);
    // 时间刚好吃完，下一段 60ms 不够一帧
    expect(p.tick(60)).toBe(0);
    expect(p.index).toBe(2);
    // 再给 60ms 正好凑满 120ms
    expect(p.tick(60)).toBe(1);
    expect(p.index).toBe(3);
  });

  it('倍速让推进变快', () => {
    const p = new Player<{ i: number }>({ frameMs: 120 });
    p.load(makeFrames(10));
    p.setSpeed(2);
    p.play();
    expect(p.tick(120)).toBe(2);
    expect(p.index).toBe(2);
  });

  it('走到末帧进入 finished', () => {
    const p = new Player<{ i: number }>({ frameMs: 120 });
    p.load(makeFrames(3));
    p.play();
    p.tick(120);
    p.tick(120);
    expect(p.index).toBe(2);
    expect(p.state).toBe('finished');
  });

  it('在末帧继续 tick 不会越界', () => {
    const p = new Player<{ i: number }>({ frameMs: 120 });
    p.load(makeFrames(3));
    p.play();
    p.tick(120);
    p.tick(120);
    p.tick(5000);
    expect(p.index).toBe(2);
  });

  it('finished 之后 play 会从头开始', () => {
    const p = new Player<{ i: number }>({ frameMs: 120 });
    p.load(makeFrames(3));
    p.play();
    p.tick(120);
    p.tick(120);
    expect(p.state).toBe('finished');
    p.play();
    expect(p.index).toBe(0);
    expect(p.state).toBe('playing');
  });

  it('暂停后 tick 不再推进', () => {
    const p = new Player<{ i: number }>({ frameMs: 120 });
    p.load(makeFrames(10));
    p.play();
    p.pause();
    expect(p.tick(1000)).toBe(0);
    expect(p.index).toBe(0);
  });

  it('大跨度 tick 会被截断，避免切后台回来跳几百帧', () => {
    const p = new Player<{ i: number }>({ frameMs: 10 });
    p.load(makeFrames(500));
    p.play();
    p.tick(60_000);
    expect(p.index).toBeLessThanOrEqual(25);
  });

  it('每次状态变化都会通知订阅者', () => {
    const p = new Player<{ i: number }>();
    let hits = 0;
    const off = p.subscribe(() => {
      hits += 1;
    });
    p.load(makeFrames(5));
    p.step(1);
    p.pause();
    expect(hits).toBeGreaterThanOrEqual(2);
    off();
    p.step(1);
    expect(hits).toBeGreaterThanOrEqual(2);
  });
});
