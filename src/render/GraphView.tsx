import type { FrameKind, GraphData, GraphState } from '../core/types';

export interface GraphViewProps {
  graph: GraphData;
  state: GraphState;
  marks: string[];
  kind: FrameKind;
}

const key = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/**
 * 图算法渲染：节点 + 边。
 *
 * 用 viewBox 等比缩放（meet）而不是 ResizeObserver 像素空间，
 * 因为图里的圆形必须保持是圆——非等比拉伸会把节点压成椭圆。
 */
export function GraphView({ graph, state, marks, kind }: GraphViewProps) {
  const marked = new Set(marks);
  const onPath = new Set<string>();
  for (let i = 1; i < state.path.length; i += 1) {
    onPath.add(key(state.path[i - 1]!, state.path[i]!));
  }
  const pathNodes = new Set(state.path);

  const edgeStroke = (a: string, b: string): { stroke: string; width: number } => {
    if (onPath.has(key(a, b))) return { stroke: 'var(--warm)', width: 1.6 };
    if (marked.has(a) && marked.has(b) && kind !== 'done') return { stroke: 'var(--pivot)', width: 1.2 };
    return { stroke: 'var(--line)', width: 0.5 };
  };

  const nodeFill = (id: string): string => {
    if (state.current === id) return 'var(--accent)';
    if (pathNodes.has(id) && kind === 'done') return 'var(--warm)';
    if (marked.has(id)) {
      return kind === 'relax' ? 'var(--ok)' : kind === 'compare' ? 'var(--hot)' : 'var(--pivot)';
    }
    if (state.visited.includes(id)) return 'var(--ok)';
    if (state.frontier.includes(id)) return 'var(--pivot)';
    return 'var(--panel-2)';
  };

  const byId = new Map(graph.nodes.map((n) => [n.id, n]));

  return (
    <svg className="graphview" viewBox="-8 -8 116 116" role="img" aria-label="图算法可视化">
      {graph.edges.map((e) => {
        const a = byId.get(e.a)!;
        const b = byId.get(e.b)!;
        const { stroke, width } = edgeStroke(e.a, e.b);
        return (
          <g key={`${e.a}-${e.b}`}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeWidth={width} />
            <text
              x={(a.x + b.x) / 2}
              y={(a.y + b.y) / 2 - 1.4}
              className="edge-w"
              textAnchor="middle"
            >
              {e.w}
            </text>
          </g>
        );
      })}

      {graph.nodes.map((n) => {
        const d = state.dist[n.id];
        const fill = nodeFill(n.id);
        // 彩色节点上用深色字，深色节点上用浅色字 —— 否则白字压在橙色上几乎看不清
        const labelFill = fill === 'var(--panel-2)' ? 'var(--text)' : '#0a0a0c';
        return (
          <g key={n.id}>
            <circle
              cx={n.x}
              cy={n.y}
              r={4.2}
              fill={fill}
              stroke={state.current === n.id ? 'var(--text)' : 'var(--line)'}
              strokeWidth={state.current === n.id ? 1 : 0.4}
            />
            <text x={n.x} y={n.y + 1.1} className="node-id" fill={labelFill} textAnchor="middle">
              {n.id}
            </text>
            {d !== undefined && (
              <text x={n.x} y={n.y + 7.6} className="node-dist" textAnchor="middle">
                {d}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
