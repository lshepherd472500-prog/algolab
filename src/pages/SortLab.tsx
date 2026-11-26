import { useEffect, useState } from 'react';
import { PlayerBar } from '../components/PlayerBar';
import { PseudocodePanel } from '../components/PseudocodePanel';
import { VarsPanel } from '../components/VarsPanel';
import { usePlayer } from '../core/usePlayer';
import { getSortAlgorithm } from '../algorithms';
import { SortView } from '../render/SortView';
import { useApp } from '../state/store';
import { freshSeed } from '../core/rng';
import { buildShareUrl, parseFrame, parseInput } from '../core/url';
import { downloadReport } from '../export/report';
import { BackButton } from '../components/BackButton';
import { replaceRoute } from '../app/router';

const SIZE_MIN = 8;
const SIZE_MAX = 64;

export function SortLab({ algoId, query }: { algoId: string; query: URLSearchParams }) {
  const algo = getSortAlgorithm(algoId);
  const player = useApp((s) => s.player);
  const spec = useApp((s) => s.spec);
  const loadFor = useApp((s) => s.loadFor);
  const randomize = useApp((s) => s.randomize);
  const setSize = useApp((s) => s.setSize);

  const queryKey = query.toString();
  const [copied, setCopied] = useState(false);

  usePlayer(player);

  // 进入工作台：优先读 URL 里的输入定义和帧号，否则随机一组
  useEffect(() => {
    const fromUrl = parseInput(query);
    if (fromUrl) {
      loadFor(algoId, fromUrl, parseFrame(query));
    } else {
      loadFor(algoId, { kind: 'random', n: 16, seed: freshSeed() });
    }
    // query 由 queryKey 代表
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [algoId, queryKey]);

  // 键盘快捷键：空格播放/暂停，左右单步
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // 未识别的按键（key 为空）不处理：
      // 某些输入法和自动化工具会先发一个 key='' 的 keydown，
      // 不挡掉的话空格会被处理两次，变成"按一下切两次"。
      if (!e.key || e.key === 'Unidentified') return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;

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

  const size = spec.kind === 'random' ? spec.n : spec.values.length;
  const frame = player.frame;

  function exportReport() {
    const frames = player.frames;
    const last = frames[frames.length - 1];
    if (!last) return;
    const swapLabel = algo.metricLabels?.swaps ?? '交换';

    downloadReport(
      {
        title: algo.name,
        subtitle: `n = ${size} · ${algo.complexity.time} · 完整执行 ${frames.length.toLocaleString('en-US')} 帧`,
        metrics: [
          { label: '比较次数', value: last.metrics.compares.toLocaleString('en-US') },
          { label: swapLabel, value: last.metrics.swaps.toLocaleString('en-US') },
          { label: '输入规模', value: String(size) },
          { label: '帧数', value: frames.length.toLocaleString('en-US') },
        ],
        note: `空间 ${algo.complexity.space} · 数据可由 URL 复现 · 生成于 ${new Date().toLocaleString('zh-CN')}`,
        sort: last.state,
      },
      `algolab-${algo.id}-n${size}.png`,
    );
  }

  async function share() {
    const url = buildShareUrl(algoId, spec, player.index);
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

        <label className="sizer">
          n
          <input
            type="range"
            min={SIZE_MIN}
            max={SIZE_MAX}
            step={4}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />
          <b className="num">{size}</b>
        </label>

        <button type="button" className="ghost" onClick={() => randomize(size)}>
          换一组
        </button>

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
              <SortView
                state={frame.state}
                marks={frame.marks}
                kind={frame.kind}
                animMs={Math.round(120 / player.speed)}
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
            metricKeys={['compares', 'swaps']}
            labels={algo.metricLabels}
          />
        </aside>
      </main>

      <PlayerBar player={player} />
    </div>
  );
}
