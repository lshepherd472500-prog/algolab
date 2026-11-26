import { useSyncExternalStore } from 'react';
import type { Player } from './player';

/**
 * 把 Player 接到 React 上。
 * 用 version 计数器当快照 —— 每次 bump 都会让订阅组件重渲染，
 * 组件再去读 player.frame / player.index 这些实时字段。
 */
export function usePlayer<S>(player: Player<S>): Player<S> {
  useSyncExternalStore(player.subscribe, player.getSnapshot, player.getSnapshot);
  return player;
}
