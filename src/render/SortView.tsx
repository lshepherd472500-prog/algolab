import { useEffect, useRef, useState } from 'react';
import type { FrameKind, SortState } from '../core/types';

export interface SortViewProps {
  state: SortState;
  /** 需要高亮的槽位下标（字符串形式） */
  marks: string[];
  kind: FrameKind;
  /** 高度动画时长（毫秒），跟随播放速度 */
  animMs: number;
}

/**
 * 排序柱状图。
 *
 * 两个关键设计：
 *
 * 1. 用 ResizeObserver 拿真实像素尺寸，viewBox 与元素尺寸 1:1，不做缩放。
 *    否则 preserveAspectRatio 要么留黑边、要么拉伸变形。
 *
 * 2. **按槽位渲染，不按元素身份**。柱子位置由下标决定，高度由数值决定，
 *    高度变化用 scaleY 过渡（SVG 的 height 是属性，没法用 CSS transition）。
 *    这样所有算法共用一套渲染：交换型（冒泡/快排）看起来是两根柱子换高度，
 *    写回型（归并）看起来是某个槽位被覆盖 —— 和算法的真实语义一致，
 *    也避免了归并过程中"同一元素短暂出现两次"导致的 React key 冲突。
 */
export function SortView({ state, marks, kind, animMs }: SortViewProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box) return;
      setSize({ w: Math.round(box.width), h: Math.round(box.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  const { values, fixed } = state;
  const n = values.length;

  const padTop = 18;
  const base = Math.max(padTop + 24, h - 14);
  const max = Math.max(1, ...values);
  const slot = w / Math.max(n, 1);
  const barW = Math.max(2, slot * 0.72);
  const spanY = base - padTop;

  const marked = new Set(marks.map(Number));
  const fixedSet = new Set(fixed);
  const markColor =
    kind === 'swap'
      ? 'var(--warm)'
      : kind === 'write'
        ? 'var(--accent)'
        : kind === 'compare'
          ? 'var(--hot)'
          : 'var(--pivot)';

  return (
    <div className="sortview-wrap" ref={wrapRef}>
      {w > 0 && h > 0 && (
        <svg
          className="sortview"
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          role="img"
          aria-label="排序过程可视化"
        >
          <line x1={0} y1={base + 1} x2={w} y2={base + 1} stroke="var(--line)" strokeWidth={1} />
          {values.map((value, index) => {
            const ratio = Math.max(0.015, value / max);
            const isMarked = marked.has(index);
            const isFixed = fixedSet.has(index);
            const fill = isMarked ? markColor : isFixed ? 'var(--ok)' : 'var(--bar)';
            const x = index * slot + (slot - barW) / 2;

            return (
              <g key={index} transform={`translate(${x}, ${base})`}>
                <rect
                  x={0}
                  y={-spanY}
                  width={barW}
                  height={spanY}
                  rx={Math.min(4, barW / 3)}
                  fill={fill}
                  opacity={isMarked ? 1 : isFixed ? 0.9 : 0.72}
                  style={{
                    transformBox: 'fill-box',
                    transformOrigin: 'bottom',
                    transform: `scaleY(${ratio})`,
                    transition: `transform ${animMs}ms cubic-bezier(.2,.7,.3,1)`,
                  }}
                />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
