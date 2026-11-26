/** 每个算法的主题色，卡片渐变、火花线、图表都用同一套 */

export interface AlgoTheme {
  accent: string;
  /** 12–18% 透明度的同色，用于卡片背景与高亮底 */
  soft: string;
}

const THEMES: Record<string, AlgoTheme> = {
  bubble: { accent: '#FF5A4C', soft: 'rgba(255, 90, 76, 0.15)' },
  quick: { accent: '#4C8DFF', soft: 'rgba(76, 141, 255, 0.15)' },
  merge: { accent: '#35D07F', soft: 'rgba(53, 208, 127, 0.15)' },
  bfs: { accent: '#C77DFF', soft: 'rgba(199, 125, 255, 0.15)' },
  dijkstra: { accent: '#FFA34C', soft: 'rgba(255, 163, 76, 0.15)' },
};

const FALLBACK: AlgoTheme = { accent: '#4C8DFF', soft: 'rgba(76, 141, 255, 0.15)' };

export function algoTheme(id: string): AlgoTheme {
  return THEMES[id] ?? FALLBACK;
}

export const ALGO_ACCENTS: Record<string, string> = Object.fromEntries(
  Object.entries(THEMES).map(([id, t]) => [id, t.accent]),
);
