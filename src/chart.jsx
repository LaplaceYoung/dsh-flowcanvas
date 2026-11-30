import { useId, useMemo } from 'react';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { barLayout, heatmapScale, parseChart } from './chart.mjs';
import { DisclosureSummary } from './disclosure.jsx';

function Bars({ rows }) {
  const { zero, bars } = barLayout(rows);
  return <ul className="stem-bars" style={{ '--stem-zero': zero + '%' }}>
    {rows.map(([label, value], index) => <li key={label}>
      <span className="stem-bar-label">{label}</span>
      <span className="stem-bar-track" aria-hidden="true">
        <span className="stem-bar-mark" style={{ insetInlineStart: bars[index].start + '%', width: bars[index].width + '%' }} />
      </span>
      <span className="stem-bar-value">{value}</span>
    </li>)}
  </ul>;
}

function Heatmap({ columns, rows, words, caption }) {
  const { shade, low, high } = heatmapScale(rows);
  return <>
    <div className="stem-heatmap-scroll" tabIndex={0} role="region" aria-labelledby={caption}>
      <table className="stem-heatmap" aria-labelledby={caption}>
        <thead><tr><td />{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
        <tbody>{rows.map(([label, ...values]) => <tr key={label}>
          <th scope="row">{label}</th>
          {values.map((value, index) => <td key={columns[index]} data-missing={value === null ? '' : undefined}
            style={{ '--stem-heat': (12 + 28 * shade(value)) + '%' }}>
            {value === null ? <><span aria-hidden="true">—</span><span className="stem-chart-sr">{words.plotMissing}</span></> : value}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>
    {low !== high && <div className="stem-heatmap-legend">
      <span>{low}</span><span className="stem-heatmap-gradient" aria-hidden="true" /><span>{high}</span>
    </div>}
  </>;
}

export function Chart({ spec, words }) {
  const caption = useId();
  return <figure className="stem-reading-chart" aria-labelledby={caption}>
    <figcaption id={caption}>{spec.title}{spec.unit && <span className="stem-chart-unit"> · {spec.unit}</span>}</figcaption>
    {spec.kind === 'bar' ? <Bars rows={spec.rows} /> : <Heatmap {...spec} {...{ caption, words }} />}
    {spec.note && <p className="stem-chart-note">{spec.note}</p>}
  </figure>;
}

export function ChartFence({ code, words, labels }) {
  const result = useMemo(() => {
    try { return { chart: parseChart(code) }; }
    catch (error) { return { error: error.message }; }
  }, [code]);
  return result.chart ? <Chart spec={result.chart} words={words} /> : <>
    <p role="status">{words.chartError} · {result.error}</p>
    <details className="stem-canvas-disclosure">
      <DisclosureSummary>{words.chartSource}</DisclosureSummary>
      <FenceCodeBlock lang="json" code={code} labels={labels.code} diff={false} />
    </details>
  </>;
}
