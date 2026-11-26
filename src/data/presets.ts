import type { GraphData, GraphEdge } from '../core/types';

/**
 * 预设图。坐标是 0..100 的归一化平面，渲染层只做等比缩放。
 * 不提供拖拽编辑——比赛演示 30 秒讲不完，也做不完。
 */
export interface GraphPreset {
  id: string;
  name: string;
  note: string;
  graph: GraphData;
  start: string;
  end: string;
}

const campus: GraphPreset = {
  id: 'campus',
  name: '教学园区',
  note: '8 个节点 / 11 条边，BFS 与 Dijkstra 会给出不同的路径',
  start: 'A',
  end: 'H',
  graph: {
    nodes: [
      { id: 'A', x: 12, y: 22 },
      { id: 'B', x: 36, y: 10 },
      { id: 'C', x: 62, y: 18 },
      { id: 'D', x: 14, y: 55 },
      { id: 'E', x: 38, y: 47 },
      { id: 'F', x: 64, y: 44 },
      { id: 'G', x: 86, y: 24 },
      { id: 'H', x: 74, y: 74 },
    ],
    edges: [
      { a: 'A', b: 'B', w: 4 },
      { a: 'A', b: 'D', w: 3 },
      { a: 'B', b: 'C', w: 2 },
      { a: 'B', b: 'E', w: 6 },
      { a: 'C', b: 'F', w: 3 },
      { a: 'C', b: 'G', w: 5 },
      { a: 'D', b: 'E', w: 4 },
      { a: 'E', b: 'F', w: 2 },
      { a: 'F', b: 'G', w: 3 },
      { a: 'F', b: 'H', w: 6 },
      { a: 'G', b: 'H', w: 2 },
    ],
  },
};

const mesh: GraphPreset = {
  id: 'mesh',
  name: '九宫格',
  note: '3×3 网格，横竖边权重不同，用来对比 BFS 与 Dijkstra 的差异',
  start: 'N00',
  end: 'N22',
  graph: {
    nodes: [
      { id: 'N00', x: 15, y: 15 },
      { id: 'N01', x: 50, y: 15 },
      { id: 'N02', x: 85, y: 15 },
      { id: 'N10', x: 15, y: 50 },
      { id: 'N11', x: 50, y: 50 },
      { id: 'N12', x: 85, y: 50 },
      { id: 'N20', x: 15, y: 85 },
      { id: 'N21', x: 50, y: 85 },
      { id: 'N22', x: 85, y: 85 },
    ],
    edges: [
      { a: 'N00', b: 'N01', w: 9 },
      { a: 'N01', b: 'N02', w: 2 },
      { a: 'N10', b: 'N11', w: 9 },
      { a: 'N11', b: 'N12', w: 2 },
      { a: 'N20', b: 'N21', w: 9 },
      { a: 'N21', b: 'N22', w: 2 },
      { a: 'N00', b: 'N10', w: 2 },
      { a: 'N10', b: 'N20', w: 1 },
      { a: 'N01', b: 'N11', w: 3 },
      { a: 'N11', b: 'N21', w: 1 },
      { a: 'N02', b: 'N12', w: 1 },
      { a: 'N12', b: 'N22', w: 3 },
    ],
  },
};

export const presets: GraphPreset[] = [campus, mesh];

export function getPreset(id: string): GraphPreset {
  return presets.find((p) => p.id === id) ?? campus;
}

/** 邻接表；顺序与 edges 声明顺序一致，保证帧序列可复现 */
export function adjacency(graph: GraphData, id: string): { to: string; w: number }[] {
  const out: { to: string; w: number }[] = [];
  for (const e of graph.edges) {
    if (e.a === id) out.push({ to: e.b, w: e.w });
    else if (e.b === id) out.push({ to: e.a, w: e.w });
  }
  return out;
}

export function edgeBetween(graph: GraphData, a: string, b: string): GraphEdge | undefined {
  return graph.edges.find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
}
