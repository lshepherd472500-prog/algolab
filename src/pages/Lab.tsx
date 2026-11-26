import { isGraphAlgorithm } from '../algorithms';
import { GraphLab } from './GraphLab';
import { SortLab } from './SortLab';

export interface LabProps {
  algoId: string;
  /** 由 App 统一解析后传下来：工作台自己不再订阅路由，避免重复响应 */
  query: URLSearchParams;
}

/** 工作台入口：按算法类别分发到排序工作台或图工作台 */
export function Lab({ algoId, query }: LabProps) {
  return isGraphAlgorithm(algoId) ? (
    <GraphLab algoId={algoId} query={query} />
  ) : (
    <SortLab algoId={algoId} query={query} />
  );
}
