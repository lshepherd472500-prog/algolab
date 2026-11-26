import { create } from 'zustand';
import { Player } from '../core/player';
import { getGraphAlgorithm, getSortAlgorithm } from '../algorithms';
import { freshSeed } from '../core/rng';
import { getPreset } from '../data/presets';
import { replaceRoute } from '../app/router';
import type { GraphState, SortState } from '../core/types';
import { encodeInput, resolveValues, type InputSpec } from '../core/url';

/** 两个播放器：排序一个、图一个。同一时间只有一类在工作，互不干扰 */
const sortPlayer = new Player<SortState>({ frameMs: 120 });
const graphPlayer = new Player<GraphState>({ frameMs: 320 });

const INITIAL_SPEC: InputSpec = { kind: 'random', n: 16, seed: 1234567 };

interface AppState {
  algoId: string;
  spec: InputSpec;
  values: number[];
  /** 图算法当前的图、起点、终点 */
  presetId: string;
  startNode: string;
  endNode: string;

  player: Player<SortState>;
  graphPlayback: Player<GraphState>;

  loadFor(algoId: string, spec: InputSpec, frame?: number | null): void;
  loadGraph(algoId: string, presetId: string, start: string, end: string, frame?: number | null): void;
  randomize(n?: number): void;
  setSize(size: number): void;
}

function syncHash(hash: string): void {
  replaceRoute(hash);
}

export const useApp = create<AppState>((set, get) => ({
  algoId: 'bubble',
  spec: INITIAL_SPEC,
  values: resolveValues(INITIAL_SPEC),
  presetId: 'campus',
  startNode: 'A',
  endNode: 'H',
  player: sortPlayer,
  graphPlayback: graphPlayer,

  loadFor(algoId, spec, frame) {
    const algo = getSortAlgorithm(algoId);
    const values = resolveValues(spec);
    const seed = spec.kind === 'random' ? spec.seed : 0;
    const frames = algo.build({ values }, seed);

    sortPlayer.load(frames);
    if (frame !== null && frame !== undefined) sortPlayer.seek(frame);

    set({ algoId, spec, values });
    syncHash(`#/lab/${algoId}?${encodeInput(spec)}`);
  },

  loadGraph(algoId, presetId, start, end, frame) {
    const algo = getGraphAlgorithm(algoId);
    const preset = getPreset(presetId);
    const frames = algo.build({ graph: preset.graph, start, end }, 0);

    graphPlayer.load(frames);
    if (frame !== null && frame !== undefined) graphPlayer.seek(frame);

    set({ algoId, presetId, startNode: start, endNode: end });
    syncHash(`#/lab/${algoId}?preset=${presetId}&start=${start}&end=${end}`);
  },

  randomize(nextSize) {
    const { algoId, spec } = get();
    const n = nextSize ?? (spec.kind === 'random' ? spec.n : spec.values.length);
    get().loadFor(algoId, { kind: 'random', n, seed: freshSeed() });
  },

  setSize(size) {
    get().randomize(size);
  },
}));
