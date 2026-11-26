import type { AlgorithmSpec, GraphInput, GraphState, SortInput, SortState } from '../core/types';
import { bubble } from './bubble';
import { quick } from './quick';
import { merge } from './merge';
import { bfs } from './bfs';
import { dijkstra } from './dijkstra';

export type SortAlgorithm = AlgorithmSpec<SortInput, SortState>;
export type GraphAlgorithm = AlgorithmSpec<GraphInput, GraphState>;

export const sortAlgorithms: SortAlgorithm[] = [bubble, quick, merge];
export const graphAlgorithms: GraphAlgorithm[] = [bfs, dijkstra];

export function getSortAlgorithm(id: string): SortAlgorithm {
  return sortAlgorithms.find((a) => a.id === id) ?? bubble;
}

export function getGraphAlgorithm(id: string): GraphAlgorithm {
  return graphAlgorithms.find((a) => a.id === id) ?? bfs;
}

export function isGraphAlgorithm(id: string): boolean {
  return graphAlgorithms.some((a) => a.id === id);
}

export function getAlgorithmName(id: string): string | null {
  return [...sortAlgorithms, ...graphAlgorithms].find((a) => a.id === id)?.name ?? null;
}
