import { useEffect, useRef } from 'react';
import { Player } from '../core/player';
import { usePlayer } from '../core/usePlayer';
import { randomValues } from '../core/rng';
import { SortView } from '../render/SortView';
import type { SortAlgorithm } from '../algorithms';
import type { SortState } from '../core/types';

const MINI_N = 12;
const MINI_SEED = 20260101;

export interface MiniCanvasProps {
  algo: SortAlgorithm;
  /** 点击步骤时跳到的伪代码行；seq 保证连续点同一行也能重新触发 */
  jump: { line: number; seq: number } | null;
}

/**
 * 详情页用的只读迷你画布。
 * 独立一个 Player 实例，规模固定 n=12、2x 播放，进来自己演示一遍。
 */
export function MiniCanvas({ algo, jump }: MiniCanvasProps) {
  const playerRef = useRef<Player<SortState> | null>(null);
  if (playerRef.current === null) playerRef.current = new Player<SortState>({ frameMs: 60 });
  const player = playerRef.current;

  usePlayer(player);

  useEffect(() => {
    const values = randomValues(MINI_N, MINI_SEED);
    player.load(algo.build({ values }, MINI_SEED));
    player.setSpeed(2);
    player.play();
    return () => player.destroy();
  }, [algo, player]);

  useEffect(() => {
    if (!jump) return;
    const idx = player.indexOfLine(jump.line);
    if (idx >= 0) {
      player.pause();
      player.seek(idx);
    }
  }, [jump, player]);

  const frame = player.frame;

  return (
    <div className="minicard">
      <div className="mini-stage">
        {frame ? (
          <SortView
            state={frame.state}
            marks={frame.marks}
            kind={frame.kind}
            animMs={Math.round(60 / player.speed)}
          />
        ) : (
          <div className="empty">生成中…</div>
        )}
      </div>
      <div className="mini-foot">
        <span className="note-inline">
          <span className={`dot dot-${frame?.kind ?? 'visit'}`} />
          {frame?.note ?? ''}
        </span>
        <button
          type="button"
          className="ghost small"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            player.reset();
            player.play();
          }}
        >
          重播
        </button>
      </div>
    </div>
  );
}
