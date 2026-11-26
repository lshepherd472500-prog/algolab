import type { GraphData, SortState } from '../core/types';

/**
 * 导出学习报告为 PNG。
 *
 * 为什么不用 html2canvas 截 DOM：暗色主题 + 自定义字体 + SVG 三件套下它
 * 的支持都不稳，经常导出一片空白或字体回退成宋体。这里的做法是
 * 用 Canvas 2D 按同一套视觉 token **重画**一张报告版式——所见即所得，
 * 而且可以独立排版，比截图更像"报告"。
 */

export interface ReportMetric {
  label: string;
  value: string;
}

export interface ReportGraph {
  graph: GraphData;
  path: string[];
  visited: string[];
  dist: Record<string, number>;
}

export interface ReportModel {
  title: string;
  subtitle: string;
  metrics: ReportMetric[];
  note: string;
  /** 排序：最终数组；有值就画柱状图 */
  sort?: SortState;
  /** 图：最终状态；有值就画网络图 */
  graph?: ReportGraph;
}

const W = 1200;
const H = 720;
const PAD = 56;

const COLORS = {
  bg: '#0a0a0c',
  panel: '#141417',
  line: '#26262b',
  text: '#f2f2f5',
  dim: '#8a8a94',
  bar: '#3a3a44',
  accent: '#4c8dff',
  ok: '#35d07f',
  warm: '#ffa34c',
  hot: '#ff5a4c',
};

const SANS = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';
const MONO = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

export function renderReport(model: ReportModel): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const dpr = 2;
  canvas.width = W * dpr;
  canvas.height = H * dpr;

  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // 底板
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);

  // 标题
  ctx.fillStyle = COLORS.text;
  ctx.font = `900 44px ${SANS}`;
  ctx.textBaseline = 'top';
  ctx.fillText(model.title, PAD, PAD);

  ctx.fillStyle = COLORS.dim;
  ctx.font = `16px ${SANS}`;
  ctx.fillText(model.subtitle, PAD, PAD + 58);

  // 指标行
  const metricsTop = PAD + 108;
  const cardW = 240;
  const cardH = 92;
  model.metrics.forEach((m, i) => {
    const x = PAD + i * (cardW + 16);
    ctx.fillStyle = COLORS.panel;
    roundRect(ctx, x, metricsTop, cardW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    roundRect(ctx, x, metricsTop, cardW, cardH, 14);
    ctx.stroke();

    ctx.fillStyle = COLORS.dim;
    ctx.font = `13px ${SANS}`;
    ctx.fillText(m.label, x + 18, metricsTop + 20);

    ctx.fillStyle = COLORS.text;
    ctx.font = `700 28px ${MONO}`;
    ctx.fillText(m.value, x + 18, metricsTop + 46);
  });

  // 图表区
  const chartTop = metricsTop + cardH + 28;
  const chartH = H - chartTop - PAD - 40;
  const chartW = W - PAD * 2;

  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, PAD, chartTop, chartW, chartH, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.line;
  roundRect(ctx, PAD, chartTop, chartW, chartH, 16);
  ctx.stroke();

  if (model.sort) {
    drawBars(ctx, model.sort, PAD + 28, chartTop + 28, chartW - 56, chartH - 56);
  } else if (model.graph) {
    drawGraph(ctx, model.graph, PAD + 28, chartTop + 28, chartW - 56, chartH - 56);
  }

  // 脚注
  ctx.fillStyle = COLORS.dim;
  ctx.font = `14px ${SANS}`;
  ctx.fillText(model.note, PAD, H - PAD);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `700 15px ${SANS}`;
  ctx.fillText('ALGOLAB', W - PAD, H - PAD);
  ctx.textAlign = 'left';

  return canvas;
}

function drawBars(
  ctx: CanvasRenderingContext2D,
  state: SortState,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const { values, fixed } = state;
  if (values.length === 0) return;

  const max = Math.max(1, ...values);
  const slot = w / values.length;
  const barW = Math.max(2, slot * 0.68);
  const baseY = y + h;

  values.forEach((v, i) => {
    const bh = Math.max(2, (v / max) * (h - 8));
    ctx.fillStyle = fixed.includes(i) ? COLORS.ok : COLORS.bar;
    const bx = x + i * slot + (slot - barW) / 2;
    roundRect(ctx, bx, baseY - bh, barW, bh, Math.min(3, barW / 3));
    ctx.fill();
  });
}

function drawGraph(
  ctx: CanvasRenderingContext2D,
  data: ReportGraph,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const { graph, path, visited, dist } = data;
  const scale = Math.min(w, h) / 108;
  const ox = x + (w - 100 * scale) / 2 + 4 * scale;
  const oy = y + (h - 100 * scale) / 2 + 4 * scale;
  const px = (v: number) => ox + v * scale;
  const py = (v: number) => oy + v * scale;

  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const onPath = new Set<string>();
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1]!;
    const b = path[i]!;
    onPath.add(a < b ? `${a}|${b}` : `${b}|${a}`);
  }

  // 边
  for (const e of graph.edges) {
    const a = byId.get(e.a)!;
    const b = byId.get(e.b)!;
    const isPath = onPath.has(e.a < e.b ? `${e.a}|${e.b}` : `${e.b}|${e.a}`);
    ctx.strokeStyle = isPath ? COLORS.warm : COLORS.line;
    ctx.lineWidth = isPath ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(px(a.x), py(a.y));
    ctx.lineTo(px(b.x), py(b.y));
    ctx.stroke();

    ctx.fillStyle = COLORS.dim;
    ctx.font = `11px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(e.w), px((a.x + b.x) / 2), py((a.y + b.y) / 2) - 8);
  }

  // 节点
  const inPath = new Set(path);
  for (const n of graph.nodes) {
    const r = 4.2 * scale;
    ctx.beginPath();
    ctx.arc(px(n.x), py(n.y), r, 0, Math.PI * 2);
    ctx.fillStyle = inPath.has(n.id) ? COLORS.warm : visited.includes(n.id) ? COLORS.ok : '#1a1a1f';
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = inPath.has(n.id) || visited.includes(n.id) ? '#0a0a0c' : COLORS.text;
    ctx.font = `700 ${Math.round(3.2 * scale)}px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(n.id, px(n.x), py(n.y));

    const d = dist[n.id];
    if (d !== undefined) {
      ctx.fillStyle = COLORS.dim;
      ctx.font = `${Math.round(2.8 * scale)}px ${MONO}`;
      ctx.fillText(String(d), px(n.x), py(n.y) + r + 9);
    }
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** 生成并下载 PNG */
export function downloadReport(model: ReportModel, filename: string): void {
  const canvas = renderReport(model);
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
