import { useEffect, useRef, useState } from 'react';
import { graphAlgorithms, sortAlgorithms } from '../algorithms';
import { getMeta } from '../data/meta';
import { bench } from '../data/bench';
import { algoTheme } from '../data/theme';
import { Curve } from '../render/Curve';
import { NavMenu } from '../components/NavMenu';

const REF_ITEMS = [
  { href: '#/ref/guide', label: '使用指南' },
  { href: '#/ref/complexity', label: '复杂度速查' },
  { href: '#/ref/glossary', label: '术语表' },
];

const CURVE_SERIES = sortAlgorithms.map((a) => ({
  id: a.id,
  name: a.name,
  color: algoTheme(a.id).accent,
  values: bench.series[a.id]?.compares ?? [],
}));

export function Library() {
  const rowRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const sync = () => {
    const el = rowRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
  };

  useEffect(() => {
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  const nudge = (dir: 1 | -1) => {
    rowRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  return (
    <div className="library">
      <header className="topbar">
        <a className="brand" href="#/">
          ALGO<span>LAB</span>
        </a>
        <div className="spacer" />
        <a className="ghost small" href="#/compare">
          对比台
        </a>
        <NavMenu label="参考" items={REF_ITEMS} />
      </header>

      <section className="hero-split">
        <div className="hero-left">
          <h1>
            算法执行
            <br />
            <span className="accent">可回放的调试台</span>
          </h1>
          <p className="hero-sub">交互式算法可视化实验室</p>
          <div className="hero-cta">
            <a className="btn primary" href="#/lab/bubble">
              打开工作台
            </a>
            <a className="btn ghost" href="#/ref/guide">
              怎么用
            </a>
          </div>
        </div>

        <div className="hero-chart">
          <div className="hero-chart-head">
            <span>比较次数随规模增长</span>
            <span className="hint">n = 8 → 64 · 随机输入均值</span>
          </div>
          <Curve sizes={bench.sizes} series={CURVE_SERIES} height={232} />
        </div>
      </section>

      <section className="algo-section">
        <div className="section-head">
          <h2>算法</h2>
          <div className="spacer" />
          <button
            type="button"
            className="round-btn"
            disabled={atStart}
            onClick={() => nudge(-1)}
            aria-label="向左"
          >
            ‹
          </button>
          <button
            type="button"
            className="round-btn"
            disabled={atEnd}
            onClick={() => nudge(1)}
            aria-label="向右"
          >
            ›
          </button>
        </div>

        <div className="algo-row" ref={rowRef} onScroll={sync}>
          {sortAlgorithms.map((algo) => (
            <AlgoCard
              key={algo.id}
              id={algo.id}
              name={algo.name}
              category="排序"
              complexity={algo.complexity.time}
              summary={getMeta(algo.id)?.summary ?? ''}
              spark={
                <Sparkline
                  values={bench.series[algo.id]?.compares ?? []}
                  color={algoTheme(algo.id).accent}
                />
              }
              detailHref={`#/a/${algo.id}`}
            />
          ))}

          {graphAlgorithms.map((algo) => (
            <AlgoCard
              key={algo.id}
              id={algo.id}
              name={algo.name}
              category="图"
              complexity={algo.complexity.time}
              summary={getMeta(algo.id)?.summary ?? ''}
              spark={<GraphDoodle color={algoTheme(algo.id).accent} />}
              detailHref={`#/a/${algo.id}`}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

interface AlgoCardProps {
  id: string;
  name: string;
  category: string;
  complexity: string;
  summary: string;
  spark: React.ReactNode;
  detailHref: string;
}

function AlgoCard({ id, name, category, complexity, summary, spark, detailHref }: AlgoCardProps) {
  const theme = algoTheme(id);

  return (
    <article
      className="algo-card"
      style={{ ['--accent' as string]: theme.accent, ['--accent-soft' as string]: theme.soft }}
    >
      {/* 整卡可点：铺一层透明链接，卡片里其它链接再抬到它上面 */}
      <a className="card-hit" href={`#/lab/${id}`} aria-label={`打开 ${name} 工作台`} />

      <div className="algo-card-top">
        <span className="tag">{category}</span>
        <span className="mono">{complexity}</span>
      </div>

      <h3>{name}</h3>
      <p className="algo-summary">{summary}</p>

      <div className="algo-art">{spark}</div>

      <div className="algo-actions">
        <span className="go">进入工作台 →</span>
        <a className="go dim" href={detailHref}>
          详情
        </a>
      </div>
    </article>
  );
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${38 - (v / max) * 32}`)
    .join(' ');

  return (
    <svg className="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function GraphDoodle({ color }: { color: string }) {
  return (
    <svg className="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke={color} strokeWidth={1.6} vectorEffect="non-scaling-stroke">
        <path d="M18 28 L44 12 L72 20 L86 30" opacity="0.9" />
        <path d="M18 28 L72 20" opacity="0.35" />
        <circle cx="18" cy="28" r="3.4" fill={color} stroke="none" />
        <circle cx="44" cy="12" r="3.4" fill={color} stroke="none" />
        <circle cx="72" cy="20" r="3.4" fill={color} stroke="none" />
        <circle cx="86" cy="30" r="3.4" fill={color} stroke="none" />
      </g>
    </svg>
  );
}
