import { useEffect, useRef } from 'react';
import { Player } from '../core/player';
import { usePlayer } from '../core/usePlayer';
import { GraphView } from '../render/GraphView';
import { getPreset } from '../data/presets';
import type { GraphAlgorithm } from '../algorithms';
import type { GraphState } from '../core/types';

const PRESET_ID = 'campus';

export interface GraphMiniProps {
  algo: GraphAlgorithm;
  /** 点击步骤时跳到的伪代码行；seq 保证连续点同一行也能重新触发 */
  jump: { line: number; seq: number } | null;
}

/** 图算法详情页用的迷你画布：固定校园图，进来自己演示一遍 */
export function GraphMini({ algo, jump }: GraphMiniProps) {
  const playerRef = useRef<Player<GraphState> | null>(null);
  if (playerRef.current === null) playerRef.current = new Player<GraphState>({ frameMs: 240 });
  const player = playerRef.current;
  const preset = getPreset(PRESET_ID);

  usePlayer(player);

  useEffect(() => {
    player.load(
      algo.build({ graph: preset.graph, start: preset.start, end: preset.end }, 0),
    );
    player.setSpeed(2);
    player.play();
    return () => player.destroy();
  }, [algo, player, preset]);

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
      <div className="mini-stage mini-stage--graph">
        {frame ? (
          <GraphView
            graph={preset.graph}
            state={frame.state}
            marks={frame.marks}
            kind={frame.kind}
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
