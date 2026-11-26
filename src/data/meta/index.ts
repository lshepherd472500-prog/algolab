import type { AlgorithmMeta } from './types';
import { bubbleMeta } from './bubble';
import { quickMeta } from './quick';
import { mergeMeta } from './merge';
import { bfsMeta } from './bfs';
import { dijkstraMeta } from './dijkstra';

const metas: Record<string, AlgorithmMeta> = {
  [bubbleMeta.id]: bubbleMeta,
  [quickMeta.id]: quickMeta,
  [mergeMeta.id]: mergeMeta,
  [bfsMeta.id]: bfsMeta,
  [dijkstraMeta.id]: dijkstraMeta,
};

export function getMeta(id: string): AlgorithmMeta | null {
  return metas[id] ?? null;
}

export function allMetaIds(): string[] {
  return Object.keys(metas);
}

export type { AlgorithmMeta, MetaStep } from './types';
