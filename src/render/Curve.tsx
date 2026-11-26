import { useEffect, useRef, useState } from 'react';

export interface CurveSeries {
  id: string;
  name: string;
  color: string;
  values: number[];
}

export interface CurveProps {
  sizes: number[];
  series: CurveSeries[];
  height?: number;
  /** 紧凑版：给详情页做缩略图用，边距与字号都收小 */
  compact?: boolean;
}

/**
 * 复杂度曲线（Canvas）。
 *
 * 照着 socpk 那套来：**不画网格线**，坐标轴 1px，
 * 每条线的右端直接标算法名——比图例更容易一眼对上。
 */
export function Curve({ sizes, series, height = 260, compact = false }: CurveProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [w, setW] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (box) setW(Math.round(box.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || w === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, height);

    const padL = compact ? 38 : 48;
    const padR = compact ? 76 : 104;
    const padT = compact ? 12 : 16;
    const padB = compact ? 22 : 30;
    const plotW = Math.max(10, w - padL - padR);
    const plotH = Math.max(10, height - padT - padB);

    const maxY = Math.max(1, ...series.flatMap((s) => s.values));
    const minX = sizes[0]!;
    const maxX = sizes[sizes.length - 1]!;

    const xOf = (n: number) => padL + ((n - minX) / Math.max(1, maxX - minX)) * plotW;
    const yOf = (v: number) => padT + plotH - (v / maxY) * plotH;

    const dim = '#8a8a94';
    const line = '#26262b';

    // 坐标轴
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    // Y 轴刻度（只标 0 / 中 / 顶，避免变表格）
    ctx.fillStyle = dim;
    ctx.font = `${compact ? 10 : 11}px ui-monospace, Consolas, monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const frac of [0, 0.5, 1]) {
      const v = Math.round(maxY * frac);
      ctx.fillText(String(v), padL - 8, yOf(v));
    }

    // X 轴刻度
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const n of sizes) {
      ctx.fillText(String(n), xOf(n), padT + plotH + (compact ? 6 : 8));
    }

    // 曲线
    const labels: { x: number; y: number; text: string; color: string }[] = [];
    series.forEach((s) => {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      s.values.forEach((v, i) => {
        const x = xOf(sizes[i]!);
        const y = yOf(v);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // 末端点
      const lastX = xOf(sizes[sizes.length - 1]!);
      const lastY = yOf(s.values[s.values.length - 1]!);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
      ctx.fill();
      labels.push({ x: lastX + 10, y: lastY, text: s.name, color: s.color });
    });

    // 末端直接标注；靠得太近就上下错开，避免两条线叠字
    const GAP = compact ? 12 : 14;
    labels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < labels.length; i += 1) {
      const prev = labels[i - 1]!;
      const cur = labels[i]!;
      if (cur.y - prev.y < GAP) cur.y = prev.y + GAP;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `${compact ? 11 : 12}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    for (const l of labels) {
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, l.x, l.y);
    }
  }, [w, height, sizes, series, compact]);

  return (
    <div className="curve-wrap" ref={wrapRef} style={{ height }}>
      <canvas ref={canvasRef} role="img" aria-label="比较次数随规模变化曲线" />
    </div>
  );
}
