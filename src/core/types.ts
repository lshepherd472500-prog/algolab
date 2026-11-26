/**
 * 帧协议 —— 全项目的唯一契约。
 *
 * 设计定论（见 PLAN §4）：全量快照，不做增量。
 *   - 回退/跳转 O(1)
 *   - 帧序列可 JSON 化 → 直接做快照对拍测试
 *   - 代价：内存，用 maxN 上限兜住
 */

export type AlgoCategory = 'sort' | 'graph';

export type FrameKind =
  | 'compare' // 比较两个元素
  | 'swap' // 交换
  | 'write' // 写回（归并这类"移动而非交换"的算法）
  | 'pivot' // 轮次/枢轴/游标移动
  | 'visit' // 图：访问节点
  | 'relax' // 图：松弛边
  | 'done'; // 收尾

export interface Metrics {
  compares: number;
  swaps: number;
  visits: number;
}

/** 变量面板展示用。值限定为字符串/数字，保证可序列化。 */
export type FrameVars = Record<string, string | number>;

export interface Frame<S> {
  /** 伪代码高亮行号，0-based */
  line: number;
  /** 该帧的完整状态快照，必须可 JSON 序列化 */
  state: S;
  /** 需要高亮的标记：排序用下标（字符串化的槽位号），图用节点 id */
  marks: string[];
  /** 一句话步骤说明 */
  note: string;
  kind: FrameKind;
  /** 累计值，非增量 */
  metrics: Metrics;
  /** 变量面板数据（i / j / n / dist …） */
  vars: FrameVars;
}

export interface AlgorithmSpec<I, S> {
  id: string;
  name: string;
  category: AlgoCategory;
  /** 每行一条伪代码，行号即数组下标 */
  pseudocode: string[];
  complexity: { time: string; space: string };
  limits: { maxN: number };
  /** 计数项在 UI 上的叫法，默认「比较/交换/访问」 */
  metricLabels?: Partial<Record<keyof Metrics, string>>;
  /**
   * 纯函数：输入 → 帧序列。
   * 禁止依赖 DOM、Date.now、Math.random —— 随机只能由 seed 派生。
   * 这条是"URL 分享到具体某一帧"能成立的前提。
   */
  build(input: I, seed: number): Frame<S>[];
}

/* ── 排序类算法的通用形状 ───────────────────────────── */

/**
 * 排序的视觉状态。
 *
 * 只有 values + fixed，没有元素身份 id —— 这是刻意的：
 * 归并是"写回"模型，写回过程中数组会短暂出现重复元素，
 * 一旦用 id 当 React key 就会撞 key。改成按槽位渲染后，
 * key 恒为下标，所有算法通用。
 */
export interface SortState {
  values: number[];
  /** 已确定最终位置的下标（绿色标记） */
  fixed: number[];
}

export interface SortInput {
  values: number[];
}

/* ── 图算法的通用形状 ───────────────────────────── */

export interface GraphNode {
  /** 节点 id，同时作为显示标签（'A'、'N12' …） */
  id: string;
  /** 坐标系：0..100 的归一化平面 */
  x: number;
  y: number;
}

export interface GraphEdge {
  a: string;
  b: string;
  /** 权重；无权图恒为 1 */
  w: number;
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface GraphInput {
  graph: GraphData;
  start: string;
  end: string;
}

export interface GraphState {
  /** 已处理的节点，按处理顺序 */
  visited: string[];
  /** 待处理集合：BFS 是队列，Dijkstra 是未确定集合 */
  frontier: string[];
  /** 只记录已发现的节点，缺失即 ∞（Infinity 不可 JSON 序列化） */
  dist: Record<string, number>;
  prev: Record<string, string>;
  current: string | null;
  /** 起点到终点的最短路径，收尾帧才填 */
  path: string[];
  start: string;
  end: string;
}
