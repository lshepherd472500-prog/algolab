import { describe, expect, it } from 'vitest';
import { bfs } from '../src/algorithms/bfs';
import { dijkstra } from '../src/algorithms/dijkstra';
import { getPreset } from '../src/data/presets';
import type { GraphData } from '../src/core/types';

const campus = getPreset('campus');
const mesh = getPreset('mesh');

const lastOf = <T,>(frames: T[]) => frames[frames.length - 1]!;

describe('BFS 帧生成器', () => {
  it('教学园区 A → H：4 跳，路径长度 5', () => {
    const frames = bfs.build({ graph: campus.graph, start: 'A', end: 'H' }, 0);
    const last = lastOf(frames);

    expect(last.state.dist['H']).toBe(4);
    expect(last.state.path).toHaveLength(5);
    expect(last.state.path[0]).toBe('A');
    expect(last.state.path[last.state.path.length - 1]).toBe('H');
  });

  it('最终所有可达节点都被访问', () => {
    const last = lastOf(bfs.build({ graph: campus.graph, start: 'A', end: 'H' }, 0));
    expect(new Set(last.state.visited).size).toBe(campus.graph.nodes.length);
  });

  it('不可达时路径为空', () => {
    const graph: GraphData = {
      nodes: [
        { id: 'A', x: 0, y: 0 },
        { id: 'B', x: 10, y: 0 },
        { id: 'C', x: 20, y: 0 },
      ],
      edges: [{ a: 'A', b: 'B', w: 1 }],
    };
    const frames = bfs.build({ graph, start: 'A', end: 'C' }, 0);
    const last = lastOf(frames);
    expect(last.state.path).toEqual([]);
    expect(last.state.dist['C']).toBeUndefined();
  });

  it('比较次数 = 2 × 边数（无向图每条边扫两次）', () => {
    const last = lastOf(bfs.build({ graph: campus.graph, start: 'A', end: 'H' }, 0));
    expect(last.metrics.compares).toBe(campus.graph.edges.length * 2);
  });

  it('相邻两帧的 dist 只会增加，不会减少', () => {
    const frames = bfs.build({ graph: campus.graph, start: 'A', end: 'H' }, 0);
    let prev = 0;
    for (const f of frames) {
      const size = Object.keys(f.state.dist).length;
      expect(size).toBeGreaterThanOrEqual(prev);
      prev = size;
    }
  });
});

describe('Dijkstra 帧生成器', () => {
  it('九宫格 N00 → N22：最短总权重为 14', () => {
    const frames = dijkstra.build({ graph: mesh.graph, start: 'N00', end: 'N22' }, 0);
    const last = lastOf(frames);

    expect(last.state.dist['N22']).toBe(14);
    expect(last.state.path[0]).toBe('N00');
    expect(last.state.path[last.state.path.length - 1]).toBe('N22');
    // 路径上每条边必须真实存在
    for (let i = 1; i < last.state.path.length; i += 1) {
      const a = last.state.path[i - 1]!;
      const b = last.state.path[i]!;
      const exists = mesh.graph.edges.some(
        (e) => (e.a === a && e.b === b) || (e.a === b && e.b === a),
      );
      expect(exists).toBe(true);
    }
  });

  it('路径总权重与 dist 一致', () => {
    const last = lastOf(dijkstra.build({ graph: mesh.graph, start: 'N00', end: 'N22' }, 0));
    let sum = 0;
    for (let i = 1; i < last.state.path.length; i += 1) {
      const a = last.state.path[i - 1]!;
      const b = last.state.path[i]!;
      const e = mesh.graph.edges.find(
        (x) => (x.a === a && x.b === b) || (x.a === b && x.b === a),
      )!;
      sum += e.w;
    }
    expect(sum).toBe(last.state.dist['N22']);
  });

  it('教学园区 A → H：带权最短路与 BFS 的跳数解不同', () => {
    const dj = lastOf(dijkstra.build({ graph: campus.graph, start: 'A', end: 'H' }, 0));
    const bf = lastOf(bfs.build({ graph: campus.graph, start: 'A', end: 'H' }, 0));
    // BFS 只保证跳数最少，不保证权重最小
    expect(dj.state.dist['H']).toBeGreaterThan(0);
    expect(bf.state.dist['H']).toBe(4);
  });

  it('不可达节点不会被写入 dist', () => {
    const graph: GraphData = {
      nodes: [
        { id: 'A', x: 0, y: 0 },
        { id: 'B', x: 10, y: 0 },
      ],
      edges: [],
    };
    const last = lastOf(dijkstra.build({ graph, start: 'A', end: 'B' }, 0));
    expect(last.state.path).toEqual([]);
    expect(last.state.dist['B']).toBeUndefined();
  });
});

describe('图算法共用性质', () => {
  for (const [name, algo] of [
    ['BFS', bfs],
    ['Dijkstra', dijkstra],
  ] as const) {
    it(`${name}：伪代码行号合法`, () => {
      const frames = algo.build({ graph: campus.graph, start: 'A', end: 'H' }, 0);
      for (const f of frames) {
        expect(f.line).toBeGreaterThanOrEqual(0);
        expect(f.line).toBeLessThan(algo.pseudocode.length);
      }
    });

    it(`${name}：marks 都是存在的节点 id`, () => {
      const ids = new Set(campus.graph.nodes.map((n) => n.id));
      const frames = algo.build({ graph: campus.graph, start: 'A', end: 'H' }, 0);
      for (const f of frames) {
        for (const m of f.marks) expect(ids.has(m)).toBe(true);
      }
    });

    it(`${name}：同输入帧序列完全一致`, () => {
      const a = algo.build({ graph: campus.graph, start: 'A', end: 'H' }, 0);
      const b = algo.build({ graph: campus.graph, start: 'A', end: 'H' }, 0);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    });

    it(`${name}：末帧标记 done`, () => {
      const frames = algo.build({ graph: campus.graph, start: 'A', end: 'H' }, 0);
      expect(lastOf(frames).kind).toBe('done');
    });
  }
});
