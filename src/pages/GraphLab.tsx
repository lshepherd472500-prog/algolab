import { useEffect, useState } from 'react';
import { PlayerBar } from '../components/PlayerBar';
import { PseudocodePanel } from '../components/PseudocodePanel';
import { VarsPanel } from '../components/VarsPanel';
import { usePlayer } from '../core/usePlayer';
import { getGraphAlgorithm } from '../algorithms';
import { GraphView } from '../render/GraphView';
import { useApp } from '../state/store';
import { getPreset, presets } from '../data/presets';
import { downloadReport } from '../export/report';
import { BackButton } from '../components/BackButton';
import { replaceRoute } from '../app/router';

export function GraphLab({ algoId, query }: { algoId: string; query: URLSearchParams }) {
  const algo = getGraphAlgorithm(algoId);
  const player = useApp((s) => s.graphPlayback);
  const presetId = useApp((s) => s.presetId);
  const startNode = useApp((s) => s.startNode);
  const endNode = useApp((s) => s.endNode);
  const loadGraph = useApp((s) => s.loadGraph);

  const queryKey = query.toString();
  const [copied, setCopied] = useState(false);

  usePlayer(player);

  useEffect(() => {
    const preset = getPreset(query.get('preset') ?? 'campus');
    const start = query.get('start') ?? preset.start;
    const end = query.get('end') ?? preset.end;
    const f = query.get('f');
    loadGraph(algoId, preset.id, start, end, f === null ? null : Number(f));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algoId, queryKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.key || e.key === 'Unidentified') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space' && tag === 'BUTTON') return;

      if (e.code === 'Space') {
        e.preventDefault();
        player.toggle();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        player.step(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        player.step(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player]);

  const preset = getPreset(presetId);
  const frame = player.frame;
  const nodeIds = preset.graph.nodes.map((n) => n.id);

  function exportReport() {
    const frames = player.frames;
    const last = frames[frames.length - 1];
    if (!last) return;
    const cost = last.state.dist[endNode];

    downloadReport(
      {
        title: algo.name,
        subtitle: `${preset.name} · ${startNode} → ${endNode} · ${preset.graph.nodes.length} 节点 / ${preset.graph.edges.length} 边`,
        metrics: [
          { label: '访问节点', value: String(last.metrics.visits) },
          { label: '检查边', value: String(last.metrics.compares) },
          { label: endNode === startNode ? '跳数' : '总权重', value: cost === undefined ? '∞' : String(cost) },
          { label: '帧数', value: frames.length.toLocaleString('en-US') },
        ],
        note:
          last.state.path.length > 0
            ? `路径 ${last.state.path.join(' → ')} · 生成于 ${new Date().toLocaleString('zh-CN')}`
            : `${endNode} 从 ${startNode} 不可达 · 生成于 ${new Date().toLocaleString('zh-CN')}`,
        graph: {
          graph: preset.graph,
          path: last.state.path,
          visited: last.state.visited,
          dist: last.state.dist,
        },
      },
      `algolab-${algo.id}-${preset.id}.png`,
    );
  }

  async function share() {
    const base = `${window.location.origin}${window.location.pathname}`;
    const url = `${base}#/lab/${algoId}?preset=${presetId}&start=${startNode}&end=${endNode}&f=${player.index}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('复制这个链接：', url);
    }
    replaceRoute(url.slice(url.indexOf('#/')));
  }

  return (
    <div className="lab">
      <header className="topbar">
        <a className="brand" href="#/">
          ALGO<span>LAB</span>
        </a>
        <BackButton />
        <div className="crumb">
          <span className="crumb-name">{algo.name}</span>
          <a className="detail-pill" href={`#/a/${algo.id}`}>
            详情 →
          </a>
          <em>{algo.complexity.time}</em>
        </div>
        <div className="spacer" />

        <label className="picker">
          图
          <select
            value={presetId}
            onChange={(e) => loadGraph(algoId, e.target.value, getPreset(e.target.value).start, getPreset(e.target.value).end)}
          >
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <label className="picker">
          起点
          <select value={startNode} onChange={(e) => loadGraph(algoId, presetId, e.target.value, endNode)}>
            {nodeIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>

        <label className="picker">
          终点
          <select value={endNode} onChange={(e) => loadGraph(algoId, presetId, startNode, e.target.value)}>
            {nodeIds.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>

        <button type="button" className="ghost" onClick={exportReport}>
          导出报告
        </button>

        <button type="button" onClick={share}>
          {copied ? '已复制 ✓' : '分享这一帧'}
        </button>
      </header>

      <main className="stage">
        <section className="canvas-card">
          {frame ? (
            <>
              <GraphView
                graph={preset.graph}
                state={frame.state}
                marks={frame.marks}
                kind={frame.kind}
              />
              <p className="note">
                <span className={`dot dot-${frame.kind}`} />
                {frame.note}
              </p>
            </>
          ) : (
            <div className="empty">正在生成帧序列…</div>
          )}
        </section>

        <aside className="rail">
          <PseudocodePanel lines={algo.pseudocode} active={frame?.line ?? -1} />
          <VarsPanel
            vars={frame?.vars ?? {}}
            metrics={frame?.metrics ?? { compares: 0, swaps: 0, visits: 0 }}
            metricKeys={['visits', 'compares']}
            labels={algo.metricLabels}
          />
        </aside>
      </main>

      <PlayerBar player={player} />
    </div>
  );
}
