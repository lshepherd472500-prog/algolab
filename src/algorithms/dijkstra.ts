import type { AlgorithmSpec, Frame, GraphInput, GraphState, Metrics } from '../core/types';
import { adjacency } from '../data/presets';
import { tracePath } from './bfs';

const pseudocode = [
  'Dijkstra(s):',
  '  dist[s] ← 0',
  '  while 还有未确定节点:',
  '    u ← 未确定中 dist 最小者',
  '    标记 u 已确定',
  '    for (v, w) in adj[u]:',
  '      if dist[u] + w < dist[v]:',
  '        dist[v] ← dist[u] + w',
  '        prev[v] ← u',
  '  return dist, prev',
];

function build(input: GraphInput, _seed: number): Frame<GraphState>[] {
  const { graph, start, end } = input;

  const frames: Frame<GraphState>[] = [];
  const metrics: Metrics = { compares: 0, swaps: 0, visits: 0 };

  const dist: Record<string, number> = {};
  const prev: Record<string, string> = {};
  const visited: string[] = [];
  const frontier: string[] = [];
  let current: string | null = null;

  const snap = (path: string[] = []): GraphState => ({
    visited: visited.slice(),
    frontier: frontier.slice(),
    dist: { ...dist },
    prev: { ...prev },
    current,
    path,
    start,
    end,
  });

  const push = (
    line: number,
    kind: Frame<GraphState>['kind'],
    marks: string[],
    note: string,
    vars: Frame<GraphState>['vars'],
    path: string[] = [],
  ): void => {
    frames.push({ line, kind, marks, note, vars, metrics: { ...metrics }, state: snap(path) });
  };

  dist[start] = 0;
  push(1, 'visit', [start], `起点 ${start}，dist = 0`, { 起点: start, 终点: end });

  const total = graph.nodes.length;

  while (visited.length < total) {
    // 从未确定节点里挑 dist 最小的（线性扫描，节点数 ≤12 没必要上堆）
    let u: string | null = null;
    for (const node of graph.nodes) {
      if (visited.includes(node.id)) continue;
      if (!(node.id in dist)) continue;
      if (u === null || dist[node.id]! < dist[u]!) u = node.id;
    }
    if (u === null) break; // 剩下的都不可达

    current = u;
    push(3, 'pivot', [u], `选出 ${u}（dist = ${dist[u]}）`, {
      当前: u,
      距离: dist[u]!,
      已确定: visited.length,
    });

    visited.push(u);
    metrics.visits += 1;
    frontier.length = 0;
    for (const node of graph.nodes) {
      if (!visited.includes(node.id) && node.id in dist) frontier.push(node.id);
    }

    push(4, 'visit', [u], `确定 ${u} 的最短距离 = ${dist[u]}`, {
      当前: u,
      距离: dist[u]!,
      已确定: visited.length,
    });

    if (u === end) break; // 终点确定即可收工，后面的不影响答案

    for (const { to, w } of adjacency(graph, u)) {
      metrics.compares += 1;
      const candidate = dist[u]! + w;
      const known = to in dist ? dist[to]! : null;

      push(6, 'compare', [u, to], `比较 dist[${u}]+${w}=${candidate} 与 dist[${to}]=${known ?? '∞'}`, {
        当前: u,
        候选: candidate,
        现有: known ?? '∞',
      });

      if (known === null || candidate < known) {
        dist[to] = candidate;
        prev[to] = u;
        push(8, 'relax', [to], `松弛 ${to}：${known ?? '∞'} → ${candidate}`, {
          当前: u,
          更新: to,
          距离: candidate,
        });
      }
    }
  }

  current = null;
  const path = tracePath(prev, start, end);
  const totalCost = path.length > 1 ? dist[end] : null;
  push(
    9,
    'done',
    path,
    path.length && totalCost !== null && totalCost !== undefined
      ? `最短路径 ${path.join(' → ')}，总权重 ${totalCost}`
      : `${end} 从 ${start} 不可达`,
    path.length && totalCost !== null && totalCost !== undefined
      ? { 总权重: totalCost, 跳数: path.length - 1 }
      : { 起点: start, 终点: end },
    path,
  );

  return frames;
}

export const dijkstra: AlgorithmSpec<GraphInput, GraphState> = {
  id: 'dijkstra',
  name: 'Dijkstra 最短路',
  category: 'graph',
  pseudocode,
  complexity: { time: 'O(V² + E)', space: 'O(V)' },
  limits: { maxN: 12 },
  metricLabels: { compares: '检查边', visits: '确定节点' },
  build,
};
