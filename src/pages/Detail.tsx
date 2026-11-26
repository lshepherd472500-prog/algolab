import { useMemo, useState } from 'react';
import {
  graphAlgorithms,
  sortAlgorithms,
  type GraphAlgorithm,
  type SortAlgorithm,
} from '../algorithms';
import { getMeta } from '../data/meta';
import { bench, benchAt, CURVE_COLORS } from '../data/bench';
import { getPreset } from '../data/presets';
import { Curve } from '../render/Curve';
import { BackButton } from '../components/BackButton';
import { GraphMini } from '../components/GraphMini';
import { MiniCanvas } from '../components/MiniCanvas';
import type { AlgorithmMeta } from '../data/meta/types';

export function Detail({ algoId }: { algoId: string }) {
  const sortAlgo = sortAlgorithms.find((a) => a.id === algoId) ?? null;
  const graphAlgo = graphAlgorithms.find((a) => a.id === algoId) ?? null;
  const meta = getMeta(algoId);
  const [jump, setJump] = useState<{ line: number; seq: number } | null>(null);

  const algo = sortAlgo ?? graphAlgo;

  if (!algo || !meta) {
    return (
      <div className="detail">
        <header className="topbar">
          <a className="brand" href="#/">
            ALGO<span>LAB</span>
          </a>
        </header>
        <div className="detail-body">
          <h1>没有这个算法</h1>
          <p className="lede">
            试试 <a href="#/">回到算法库</a>，目前收录 5 个算法。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="detail">
      <header className="topbar">
        <a className="brand" href="#/">
          ALGO<span>LAB</span>
        </a>
        <BackButton />
        <span className="crumb">算法详情</span>
        <div className="spacer" />
        <a className="ghost small" href={`#/lab/${algo.id}`}>
          进工作台 →
        </a>
      </header>

      <div className="detail-body">
        <div className="detail-head">
          <h1>{algo.name}</h1>
          <p className="lede">{meta.summary}</p>
        </div>

        <div className="detail-grid">
          <div className="detail-left">
            {sortAlgo ? (
              <SortPreview algo={sortAlgo} jump={jump} />
            ) : (
              <GraphPreview algo={graphAlgo!} jump={jump} />
            )}
          </div>

          <div className="detail-right">
            <MetaBlocks meta={meta} onStep={(line) => setJump({ line, seq: Date.now() })} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SortPreview({
  algo,
  jump,
}: {
  algo: SortAlgorithm;
  jump: { line: number; seq: number } | null;
}) {
  const stats = useMemo(() => benchAt(algo.id, 64), [algo.id]);
  const series = useMemo(
    () => [
      {
        id: algo.id,
        name: algo.name,
        color: CURVE_COLORS[algo.id] ?? '#4C8DFF',
        values: bench.series[algo.id]?.compares ?? [],
      },
    ],
    [algo],
  );

  return (
    <>
      <MiniCanvas algo={algo} jump={jump} />
      <div className="stats">
        <div className="stat">
          <span>比较 · n=64 均值</span>
          <b className="num">{(stats?.compares[0] ?? 0).toLocaleString('en-US')}</b>
        </div>
        <div className="stat">
          <span>{algo.metricLabels?.swaps ?? '交换'} · n=64 均值</span>
          <b className="num">{(stats?.swaps[0] ?? 0).toLocaleString('en-US')}</b>
        </div>
        <div className="stat">
          <span>空间</span>
          <b className="mono">{algo.complexity.space}</b>
        </div>
      </div>

      <section className="panel mini-curve">
        <h2 className="panel-title">比较次数随规模（随机输入均值）</h2>
        <Curve sizes={bench.sizes} series={series} height={150} compact />
      </section>

      <p className="hint">均值来自 bench.json（每个规模 8 组随机输入），可复现。</p>
    </>
  );
}

function GraphPreview({
  algo,
  jump,
}: {
  algo: GraphAlgorithm;
  jump: { line: number; seq: number } | null;
}) {
  const preset = getPreset('campus');
  const result = useMemo(() => {
    const frames = algo.build(
      { graph: preset.graph, start: preset.start, end: preset.end },
      0,
    );
    const last = frames[frames.length - 1]!;
    return {
      path: last.state.path,
      cost: last.state.dist[preset.end],
      visits: last.metrics.visits,
    };
  }, [algo, preset]);

  return (
    <>
      <GraphMini algo={algo} jump={jump} />
      <div className="stats">
        <div className="stat">
          <span>图规模</span>
          <b className="num">
            {preset.graph.nodes.length} / {preset.graph.edges.length}
          </b>
        </div>
        <div className="stat">
          <span>{preset.start} → {preset.end}</span>
          <b className="num">{result.path.length ? `${result.path.length - 1} 跳` : '不可达'}</b>
        </div>
        <div className="stat">
          <span>总权重</span>
          <b className="num">{result.cost ?? '∞'}</b>
        </div>
      </div>
      <p className="hint">
        演示图：{preset.name}（{preset.note}）。
        {result.path.length > 0 && ` 路径 ${result.path.join(' → ')}。`}
      </p>
    </>
  );
}

function MetaBlocks({ meta, onStep }: { meta: AlgorithmMeta; onStep: (line: number) => void }) {
  return (
    <>
      <section className="panel">
        <h2 className="panel-title">核心思想</h2>
        <p className="prose">{meta.idea}</p>
      </section>

      <section className="panel">
        <h2 className="panel-title">执行步骤（点一行跳到对应帧）</h2>
        <ol className="steps">
          {meta.steps.map((step) => (
            <li key={`${step.line}-${step.text}`}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onStep(step.line)}>
                <span className="mono">L{step.line + 1}</span>
                {step.text}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <h2 className="panel-title">复杂度</h2>
        <table className="kv">
          <tbody>
            <tr>
              <th>最好</th>
              <td className="mono">{meta.complexity.time.best}</td>
            </tr>
            <tr>
              <th>平均</th>
              <td className="mono">{meta.complexity.time.avg}</td>
            </tr>
            <tr>
              <th>最坏</th>
              <td className="mono">{meta.complexity.time.worst}</td>
            </tr>
            <tr>
              <th>空间</th>
              <td className="mono">{meta.complexity.space}</td>
            </tr>
            <tr>
              <th>稳定 / 原地</th>
              <td>
                {meta.complexity.stable ? '稳定' : '不稳定'} ·{' '}
                {meta.complexity.inplace ? '原地' : '非原地'}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2 className="panel-title">易错点</h2>
        <ul className="bullets">
          {meta.pitfalls.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2 className="panel-title">适用性</h2>
        <ul className="bullets">
          {meta.useCases.map((u) => (
            <li key={u}>{u}</li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h2 className="panel-title">相关算法</h2>
        <div className="chips">
          {meta.related.map((id) => {
            const target = [...sortAlgorithms, ...graphAlgorithms].find((a) => a.id === id);
            if (!target) return null;
            return (
              <a key={id} className="chip" href={`#/a/${id}`}>
                {target.name}
              </a>
            );
          })}
        </div>
      </section>
    </>
  );
}
