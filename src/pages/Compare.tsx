import { Fragment, useEffect, useMemo, useState } from 'react';
import { Player } from '../core/player';
import { usePlayer } from '../core/usePlayer';
import { getSortAlgorithm, sortAlgorithms } from '../algorithms';
import { randomValues } from '../core/rng';
import { SortView } from '../render/SortView';
import { Curve } from '../render/Curve';
import { benchAt, bench, CURVE_COLORS } from '../data/bench';
import { replaceRoute, useRoute } from '../app/router';
import { BackButton } from '../components/BackButton';
import type { SortState } from '../core/types';

const N = 32;
const SEED = 7;

export function Compare() {
  const route = useRoute();
  const [aId, setAId] = useState(() => route.query.get('a') ?? 'bubble');
  const [bId, setBId] = useState(() => route.query.get('b') ?? 'merge');

  const pa = useMemo(() => new Player<SortState>({ frameMs: 90 }), []);
  const pb = useMemo(() => new Player<SortState>({ frameMs: 90 }), []);

  const aAlgo = getSortAlgorithm(aId);
  const bAlgo = getSortAlgorithm(bId);

  const values = useMemo(() => randomValues(N, SEED), []);
  const aFrames = useMemo(() => aAlgo.build({ values }, SEED), [aAlgo, values]);
  const bFrames = useMemo(() => bAlgo.build({ values }, SEED), [bAlgo, values]);

  usePlayer(pa);
  usePlayer(pb);

  useEffect(() => {
    pa.load(aFrames);
  }, [pa, aFrames]);

  useEffect(() => {
    pb.load(bFrames);
  }, [pb, bFrames]);

  // 换算法时改写地址，方便直接分享这一屏
  useEffect(() => {
    replaceRoute(`#/compare?a=${aId}&b=${bId}`);
  }, [aId, bId]);

  const aLast = aFrames[aFrames.length - 1]!;
  const bLast = bFrames[bFrames.length - 1]!;
  const playing = pa.state === 'playing' || pb.state === 'playing';

  const curveSeries = sortAlgorithms.map((algo) => ({
    id: algo.id,
    name: algo.name,
    color: CURVE_COLORS[algo.id] ?? '#888',
    values: bench.series[algo.id]?.compares ?? [],
  }));

  const cards = [
    {
      side: 'A',
      id: aId,
      set: setAId,
      algo: aAlgo,
      player: pa,
      last: aLast,
      compare64: benchAt(aAlgo.id, 64)?.compares[0] ?? 0,
    },
    {
      side: 'B',
      id: bId,
      set: setBId,
      algo: bAlgo,
      player: pb,
      last: bLast,
      compare64: benchAt(bAlgo.id, 64)?.compares[0] ?? 0,
    },
  ];

  return (
    <div className="compare">
      <header className="topbar">
        <a className="brand" href="#/">
          ALGO<span>LAB</span>
        </a>
        <BackButton />
        <span className="crumb">对比台</span>
        <div className="spacer" />
        <button
          type="button"
          className="ghost"
          onClick={() => {
            pa.reset();
            pb.reset();
          }}
        >
          重置
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            if (playing) {
              pa.pause();
              pb.pause();
            } else {
              pa.play();
              pb.play();
            }
          }}
        >
          {playing ? '❚❚ 暂停' : '▶ 同步播放'}
        </button>
      </header>

      <div className="compare-body">
        <div className="compare-grid">
          {cards.map(({ side, id, set, algo, player, last, compare64 }) => (
            <section className="compare-card" key={side}>
              <div className="compare-head">
                <span className="chip static">{side}</span>
                <select value={id} onChange={(e) => set(e.target.value)} aria-label={`${side} 算法`}>
                  {sortAlgorithms.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <span className="mono dim">{algo.complexity.time}</span>
              </div>

              <div className="compare-canvas">
                {player.frame ? (
                  <SortView
                    state={player.frame.state}
                    marks={player.frame.marks}
                    kind={player.frame.kind}
                    animMs={90}
                  />
                ) : (
                  <div className="empty">…</div>
                )}
              </div>

              <div className="compare-stats">
                <div>
                  <span>比较 · 本组</span>
                  <b className="num">{last.metrics.compares.toLocaleString('en-US')}</b>
                </div>
                <div>
                  <span>{algo.metricLabels?.swaps ?? '交换'} · 本组</span>
                  <b className="num">{last.metrics.swaps.toLocaleString('en-US')}</b>
                </div>
                <div>
                  <span>帧数</span>
                  <b className="num">{player.total.toLocaleString('en-US')}</b>
                </div>
                <div>
                  <span>比较 · n=64 均值</span>
                  <b className="num">{compare64.toLocaleString('en-US')}</b>
                </div>
              </div>

              <div className="compare-progress">
                <div className="bar">
                  <i
                    style={{
                      width: `${(player.index / Math.max(1, player.total - 1)) * 100}%`,
                    }}
                  />
                </div>
                <span className="num dim">
                  {player.index + 1} / {player.total}
                </span>
              </div>
            </section>
          ))}
        </div>

        <section className="panel curve-card">
          <div className="curve-head">
            <h2 className="panel-title">比较次数随规模增长</h2>
            <span className="hint">随机输入 {bench.seeds.length} 组均值 · 预生成</span>
          </div>
          <Curve sizes={bench.sizes} series={curveSeries} height={280} />
        </section>

        <section className="panel table-card">
          <div className="curve-head">
            <h2 className="panel-title">横向对照</h2>
            <span className="hint">随机输入均值 · 图算法的计数依赖具体图，不在此表</span>
          </div>
          <div className="table-scroll">
            <table className="data-table bench-table">
              <thead>
                <tr>
                  <th>算法</th>
                  <th>指标</th>
                  {bench.sizes.map((n) => (
                    <th key={n} className="mono">
                      n={n}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortAlgorithms.map((algo) => {
                  const s = bench.series[algo.id];
                  if (!s) return null;
                  return (
                    <Fragment key={algo.id}>
                      <tr>
                        <td rowSpan={2}>
                          <a href={`#/a/${algo.id}`}>{algo.name}</a>
                        </td>
                        <td className="dim-cell">比较</td>
                        {s.compares.map((v, i) => (
                          <td key={i} className="mono">
                            {v.toLocaleString('en-US')}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <td className="dim-cell">{algo.metricLabels?.swaps ?? '交换'}</td>
                        {s.swaps.map((v, i) => (
                          <td key={i} className="mono">
                            {v.toLocaleString('en-US')}
                          </td>
                        ))}
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <p className="hint">
          同一组输入：n = {N}，seed = {SEED}。两边共用同一组数值，只有算法不同。
        </p>
      </div>
    </div>
  );
}
