import type { FrameVars, Metrics } from '../core/types';

export interface VarsPanelProps {
  vars: FrameVars;
  metrics: Metrics;
  /** 只展示与当前算法相关的计数项 */
  metricKeys: (keyof Metrics)[];
  /** 覆盖默认叫法，例如归并排序把「交换」改成「移动」 */
  labels?: Partial<Record<keyof Metrics, string>>;
}

const DEFAULT_LABEL: Record<keyof Metrics, string> = {
  compares: '比较',
  swaps: '交换',
  visits: '访问',
};

export function VarsPanel({ vars, metrics, metricKeys, labels }: VarsPanelProps) {
  return (
    <section className="panel">
      <h2 className="panel-title">变量</h2>
      <dl className="vars">
        {Object.entries(vars).map(([key, value]) => (
          <div className="var-row" key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="panel-title" style={{ marginTop: 16 }}>
        计数
      </h2>
      <dl className="vars">
        {metricKeys.map((key) => (
          <div className="var-row" key={key}>
            <dt>{labels?.[key] ?? DEFAULT_LABEL[key]}</dt>
            <dd className="num">{metrics[key].toLocaleString('en-US')}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
