/**
 * 算法详情页的内容契约。
 * 一个模板 × N 份数据 —— 加算法只加文件，不动组件。
 */

export interface MetaStep {
  /** 对应 pseudocode 的行号，0-based：点击该步骤可以让迷你画布跳到这一行对应的第一帧 */
  line: number;
  text: string;
}

export interface AlgorithmMeta {
  id: string;
  /** 一句话定位 */
  summary: string;
  /** 核心思想，150–300 字 */
  idea: string;
  steps: MetaStep[];
  complexity: {
    time: { best: string; avg: string; worst: string };
    space: string;
    stable: boolean;
    inplace: boolean;
  };
  /** 易错点，3 条左右 */
  pitfalls: string[];
  /** 适用 / 不适用 */
  useCases: string[];
  /** 相关算法 id */
  related: string[];
}
