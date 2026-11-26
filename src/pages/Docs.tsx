import { complexityRows, glossary } from '../data/docs';
import { guideActions, guidePaths, guideTips } from '../data/guide';
import { bench } from '../data/bench';
import { NavMenu } from '../components/NavMenu';
import { BackButton } from '../components/BackButton';

type DocsKind = 'complexity' | 'glossary' | 'guide';

const TITLES: Record<DocsKind, string> = {
  complexity: '复杂度速查',
  glossary: '术语表',
  guide: '使用指南',
};

const NEXT: Record<DocsKind, { href: string; label: string }> = {
  complexity: { href: '#/ref/glossary', label: '术语表 →' },
  glossary: { href: '#/ref/guide', label: '使用指南 →' },
  guide: { href: '#/ref/complexity', label: '复杂度速查 →' },
};

const REF_ITEMS = [
  { href: '#/ref/guide', label: '使用指南' },
  { href: '#/ref/complexity', label: '复杂度速查' },
  { href: '#/ref/glossary', label: '术语表' },
];

export function Docs({ kind }: { kind: DocsKind }) {
  return (
    <div className="detail">
      <header className="topbar">
        <a className="brand" href="#/">
          ALGO<span>LAB</span>
        </a>
        <BackButton />
        <div className="spacer" />
        <NavMenu label="参考" items={REF_ITEMS} active={`#/ref/${kind}`} />
      </header>

      <div className="detail-body">
        <div className="detail-head">
          <h1>{TITLES[kind]}</h1>
        </div>

        {kind === 'complexity' && <ComplexityTable />}
        {kind === 'glossary' && <Glossary />}
        {kind === 'guide' && <Guide />}

        <p className="hint" style={{ marginTop: 32 }}>
          <a className="chip" href={NEXT[kind].href}>
            {NEXT[kind].label}
          </a>
        </p>
      </div>
    </div>
  );
}

function Guide() {
  return (
    <div className="guide">
      <section className="guide-cards">
        {guidePaths.map((p) => (
          <a className="guide-card" key={p.kicker} href={p.href}>
            <span className="tag">{p.kicker}</span>
            <h3>{p.title}</h3>
            <p>{p.desc}</p>
            <span className="go">{p.action} →</span>
          </a>
        ))}
      </section>

      <section className="panel">
        <h2 className="section-title">怎么操作</h2>
        <table className="data-table short-table">
          <tbody>
            {guideActions.map((a) => (
              <tr key={a.action}>
                <td className="action-cell">{a.action}</td>
                <td className="note-cell">{a.how}</td>
                <td className="keys-cell">
                  {a.keys?.map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2 className="section-title">温馨提示</h2>
        <div className="tips">
          {guideTips.map((tip) => (
            <article key={tip.title} className="tip">
              <h3>{tip.title}</h3>
              <p>{tip.desc}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function ComplexityTable() {
  const idx = bench.sizes.indexOf(64);
  return (
    <section className="panel" style={{ marginTop: 24 }}>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>算法</th>
              <th>最好</th>
              <th>平均</th>
              <th>最坏</th>
              <th>空间</th>
              <th>稳定性</th>
              <th>原地</th>
              <th>比较 · n=64 均值</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {complexityRows.map((row) => {
              const measured = bench.series[row.id]?.compares[idx];
              return (
                <tr key={row.id}>
                  <td>
                    <a href={`#/a/${row.id}`}>{row.name}</a>
                  </td>
                  <td className="mono">{row.best}</td>
                  <td className="mono">{row.avg}</td>
                  <td className="mono">{row.worst}</td>
                  <td className="mono">{row.space}</td>
                  <td>{row.stable}</td>
                  <td>{row.inplace}</td>
                  <td className="mono accent-cell">
                    {measured === undefined ? '—' : measured.toLocaleString('en-US')}
                  </td>
                  <td className="note-cell">{row.note}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="hint" style={{ marginTop: 12 }}>
        实测列由 scripts/gen-bench.mjs 预生成：每个规模跑 {bench.seeds.length} 组随机输入取均值。
        图算法的计数依赖具体图，不在此列。
      </p>
    </section>
  );
}

function Glossary() {
  return (
    <section className="glossary">
      {glossary.map((g) => (
        <article className="term" key={g.term}>
          <h3>
            {g.term}
            <span className="mono">{g.en}</span>
          </h3>
          <p>{g.desc}</p>
        </article>
      ))}
    </section>
  );
}
