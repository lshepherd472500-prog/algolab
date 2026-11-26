import { useEffect, useRef } from 'react';

export interface PseudocodePanelProps {
  lines: string[];
  /** 当前高亮行号，0-based */
  active: number;
}

export function PseudocodePanel({ lines, active }: PseudocodePanelProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // 伪代码超出面板高度时会滚动，保证当前行始终可见
  useEffect(() => {
    const list = listRef.current;
    if (!list || active < 0) return;
    const el = list.children[active] as HTMLElement | undefined;
    if (!el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [active]);

  return (
    <section className="panel">
      <h2 className="panel-title">伪代码</h2>
      <ol className="pseudo" ref={listRef}>
        {lines.map((line, i) => (
          <li key={i} className={i === active ? 'active' : undefined} aria-current={i === active}>
            <span className="ln">{i + 1}</span>
            <code>{line}</code>
          </li>
        ))}
      </ol>
    </section>
  );
}
