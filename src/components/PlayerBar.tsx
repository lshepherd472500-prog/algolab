import type { MouseEvent } from 'react';
import type { Player } from '../core/player';

const SPEEDS = [0.5, 1, 2, 4];

/**
 * 鼠标点击不抢焦点。
 * 否则点完播放键焦点停在按钮上，之后按空格会触发按钮原生 click，
 * 和全局快捷键叠成"按一次空格 = 切两次"。
 */
const keepFocus = (e: MouseEvent<HTMLButtonElement>) => e.preventDefault();

export interface PlayerBarProps<S> {
  player: Player<S>;
}

export function PlayerBar<S>({ player }: PlayerBarProps<S>) {
  const atStart = player.index === 0;
  const atEnd = player.index >= player.total - 1;

  return (
    <div className="playerbar">
      <div className="pb-buttons">
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => player.reset()}
          title="回到开头"
          aria-label="回到开头"
        >
          ⏮
        </button>
        <button
          type="button"
          className="step"
          onMouseDown={keepFocus}
          onClick={() => player.step(-1)}
          disabled={atStart}
          title="上一帧（←）"
          aria-label="上一帧"
        >
          −1
        </button>
        <button
          type="button"
          className="primary play"
          onMouseDown={keepFocus}
          onClick={() => player.toggle()}
          title="播放 / 暂停（空格）"
          aria-label={player.isPlaying ? '暂停' : '播放'}
        >
          {player.isPlaying ? '❚❚' : '▶'}
        </button>
        <button
          type="button"
          className="step"
          onMouseDown={keepFocus}
          onClick={() => player.step(1)}
          disabled={atEnd}
          title="下一帧（→）"
          aria-label="下一帧"
        >
          +1
        </button>
      </div>

      <input
        className="pb-seek"
        type="range"
        min={0}
        max={Math.max(0, player.total - 1)}
        value={player.index}
        onChange={(e) => player.seek(Number(e.target.value))}
        aria-label="进度"
      />

      <div className="pb-count">
        <b>{player.total === 0 ? 0 : player.index + 1}</b>
        <span> / {player.total}</span>
      </div>

      <select
        className="pb-speed"
        value={player.speed}
        onChange={(e) => player.setSpeed(Number(e.target.value))}
        aria-label="播放速度"
      >
        {SPEEDS.map((s) => (
          <option key={s} value={s}>
            {s}x
          </option>
        ))}
      </select>
    </div>
  );
}
