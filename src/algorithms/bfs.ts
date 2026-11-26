import type { AlgorithmSpec, Frame, GraphInput, GraphState, Metrics } from '../core/types';
import { adjacency } from '../data/presets';

const pseudocode = [
  'BFS(s):',
  '  queue ← [s]; dist[s] ← 0',
  '  while queue 非空:',
  '    u ← queue.shift()',
  '    for (v, w) in adj[u]:',
  '      if v 未发现:',
  '        dist[v] ← dist[u] + 1',
  '        prev[v] ← u',
  '        queue.push(v)',
  '  return dist, prev',
];

/** 从 prev 链还原 start → end 的路径 */
export function tracePath(prev: Record<string, string>, start: string, end: string): string[] {
  if (start === end) return [start];
  const path: string[] = [];
  let cur: string | undefined = end;
  const guard = new Set<string>();
  while (cur) {
    if (guard.has(cur)) return [];
    guard.add(cur);
    path.push(cur);
    if (cur === start) return path.reverse();
    cur = prev[cur];
  }
  return [];
}

function build(input: GraphInput, _seed: number): Frame<GraphState>[] {
  const { graph, start, end } = input;

  const frames: Frame<GraphState>[] = [];
  const metrics: Metrics = { compares: 0, swaps: 0, visits: 0 };

  const dist: Record<string, number> = {};
  const prev: Record<string, string> = {};
  const visited: string[] = [];
  const queue: string[] = [];
  let current: string | null = null;

  const snap = (path: string[] = []): GraphState => ({
    visited: visited.slice(),
    frontier: queue.slice(),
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
  queue.push(start);
  push(1, 'visit', [start], `起点 ${start} 入队，dist = 0`, { 起点: start, 终点: end });

  while (queue.length > 0) {
    const u = queue.shift()!;
    current = u;
    visited.push(u);
    metrics.visits += 1;

    push(3, 'visit', [u], `出队 ${u}（第 ${metrics.visits} 个）`, {
      当前: u,
      距离: dist[u] ?? -1,
      队列: queue.length,
    });

    for (const { to } of adjacency(graph, u)) {
      metrics.compares += 1;
      push(5, 'compare', [u, to], `检查边 ${u} → ${to}`, {
        当前: u,
        检查: to,
        已发现: to in dist ? '是' : '否',
      });

      if (!(to in dist)) {
        dist[to] = (dist[u] ?? 0) + 1;
        prev[to] = u;
        queue.push(to);
        push(8, 'relax', [to], `发现 ${to}，dist = ${dist[to]}`, {
          当前: u,
          发现: to,
          距离: dist[to]!,
        });
      }
    }
  }

  current = null;
  const path = tracePath(prev, start, end);
  push(
    9,
    'done',
    path,
    path.length
      ? `最短路径 ${path.join(' → ')}，共 ${path.length - 1} 跳`
      : `${end} 从 ${start} 不可达`,
    path.length ? { 跳数: path.length - 1, 起点: start, 终点: end } : { 起点: start, 终点: end },
    path,
  );

  return frames;
}

export const bfs: AlgorithmSpec<GraphInput, GraphState> = {
  id: 'bfs',
  name: '广度优先搜索',
  category: 'graph',
  pseudocode,
  complexity: { time: 'O(V + E)', space: 'O(V)' },
  limits: { maxN: 12 },
  metricLabels: { compares: '检查边', visits: '访问节点' },
  build,
};
