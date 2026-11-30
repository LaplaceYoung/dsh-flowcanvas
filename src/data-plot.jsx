import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DisclosureSummary } from './disclosure.jsx';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { DataTable } from './data-table.jsx';
import { linearTicks, logTicks, nearestSample, panelAxes, parseDataPlot, plotQuote, readingsAt,
  samplePositions, scaleDomain, tickLabel, tickLayout } from './data-plot.mjs';

const dash = [undefined, '5 3', '2 3'];

const axisLabel = ({ label, unit }) => unit ? label + ' (' + unit + ')' : label;

function Mark({ x, y, index, size = 2.5 }) {
  if (index === 1) return <rect x={x - size} y={y - size} width={2 * size} height={2 * size} fill="currentColor" />;
  if (index === 2) return <path d={`M${x} ${y - size} l${size} ${size} l${-size} ${size} l${-size} ${-size} Z`} fill="currentColor" />;
  return <circle cx={x} cy={y} r={size} fill="currentColor" />;
}

function PlotPanel({ panel, axis, left, positions, position, showX, choose, xTitle, logarithmic, width }) {
  const transformX = logarithmic ? Math.log10 : x => x;
  const min = transformX(positions[0]);
  const max = transformX(positions.at(-1));
  const [minX, maxX] = logarithmic && min === max ? [min - 0.5, max + 0.5] : scaleDomain(min, max);
  const xTicks = logarithmic ? logTicks(minX, maxX) : linearTicks.map(tick => minX + (maxX - minX) * tick);
  const { minY, maxY, labels } = axis;
  const right = width - 18;
  const top = 15, bottom = top + Math.max(112, Math.min(160, Math.round(width / 3.4)));
  const px = x => left + (right - left) * ((x - minX) / (maxX - minX));
  const py = y => bottom - (bottom - top) * ((y - minY) / (maxY - minY));
  const selectedX = px(transformX(position));
  const height = bottom + (showX ? 27 : 10);
  const xLabels = xTicks.map(tick => ({ x: px(tick), text: tickLabel(logarithmic ? 10 ** tick : tick) }));
  const visibleLabels = showX ? tickLayout(xLabels, width) : new Map();

  function selectPoint(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * width;
    const y = (event.clientY - rect.top) / rect.height * height;
    if (x < left - 10 || x > right + 10 || y < 0 || y > bottom + 10) return;
    const coordinate = minX + (x - left) / (right - left) * (maxX - minX);
    choose(nearestSample(positions, logarithmic ? 10 ** coordinate : coordinate, logarithmic));
  }

  return <div className="stem-data-panel">
    <div className="stem-data-panel-heading">
      <span>{panel.name} <span className="stem-data-axis">· {axisLabel(panel.y)}</span></span>
      <ul className="stem-data-legend">
        {panel.series.map((series, index) => <li key={series.name} data-series={index}>
          <svg aria-hidden="true" viewBox="0 0 24 12" width="24" height="12">
            {series.mode === 'line' && <path d="M1 6H23" stroke="currentColor" strokeDasharray={dash[index]} />}
            <Mark x={12} y={6} index={index} />
          </svg>
          <span>{series.name}</span>
        </li>)}
      </ul>
    </div>
    <svg className="stem-data-chart" dir="ltr" viewBox={`0 0 ${width} ${height}`} width={width} height={height}
      role="img" aria-label={panel.name + ' · ' + axisLabel(panel.y) + ' / ' + xTitle} onClick={selectPoint}>
      <g className="stem-data-ticks">
        {linearTicks.map((tick, index) => {
          const y = bottom - (bottom - top) * tick;
          return <g key={tick}>
            <path d={`M${left} ${y}H${right}`} />
            <text x={left - 7} y={y} dominantBaseline="middle" textAnchor="end">{labels[index]}</text>
          </g>;
        })}
        {xLabels.map(({ x, text }, index) => <g key={index}>
          <path d={`M${x} ${top}V${bottom}`} />
          {visibleLabels.has(x) && <text x={visibleLabels.get(x)} y={bottom + 18} textAnchor="middle">{text}</text>}
        </g>)}
      </g>
      <path className="stem-data-axis-line" d={`M${left} ${top}V${bottom}H${right}`} />
      <path className="stem-data-cursor-line" d={`M${selectedX} ${top}V${bottom}`} />
      {panel.series.map(({ name, samples, mode }, index) => <g data-series={index} key={name}>
        {mode === 'line' && <polyline className="stem-data-trace" strokeDasharray={dash[index]}
          points={samples.map(([x, y]) => `${px(transformX(x))},${py(y)}`).join(' ')} />}
        {samples.map(([x, y, error]) => {
          const selected = x === position;
          if (!selected && mode === 'line' && samples.length > 1 && error === undefined) return null;
          const cx = px(transformX(x)), cy = py(y);
          const cap = 3.5;
          return <g key={x}>
            {error > 0 && <path className="stem-data-whisker"
              d={`M${cx - cap} ${py(y + error)}h${cap * 2}m${-cap} 0V${py(y - error)}m${-cap} 0h${cap * 2}`} />}
            <Mark x={cx} y={cy} index={index} size={selected ? 4.25 : 2.5} />
          </g>;
        })}
      </g>)}
    </svg>
    {showX && <div className="stem-data-x-axis">{xTitle}</div>}
  </div>;
}

const readValue = ({ value, uncertainty }, missing) =>
  value === null ? missing : uncertainty === undefined ? value : value + ' ± ' + uncertainty;

export function DataPlot({ spec, inputActions, words, selection }) {
  const id = useId();
  const figure = useRef(null);
  const [width, setWidth] = useState(440);
  useLayoutEffect(() => {
    const element = figure.current;
    const measure = value => setWidth(Math.max(180, Math.round(value)));
    measure(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const positions = useMemo(() => samplePositions(spec.panels), [spec.panels]);
  const { axes, left } = useMemo(() => panelAxes(spec.panels), [spec.panels]);
  const [localIndex, setIndex] = useState(0);
  const [notice, setNotice] = useState('');
  const [showData, setShowData] = useState(false);
  const index = selection ? Math.max(0, positions.indexOf(selection.position)) : Math.min(localIndex, positions.length - 1);
  const position = positions[index];
  const panels = readingsAt(spec.panels, position);
  const logarithmic = spec.x.scale === 'log';
  const xTitle = axisLabel(spec.x);
  const xCaption = logarithmic ? xTitle + ' · ' + words.plotLogScale : xTitle;

  function choose(index) {
    if (selection) selection.setPosition(positions[index]);
    else setIndex(index);
    setNotice('');
  }
  function reference() {
    const quote = plotQuote(spec, position, panels, words.plotSample);
    setNotice(inputActions.insertQuote(quote.text, quote.summary) ? words.drafted : words.tryAgain);
  }

  return <figure ref={figure} className="stem-data-plot" aria-labelledby={id}>
    <figcaption id={id}>{spec.title}</figcaption>
    <div className="stem-data-panels">
      {spec.panels.map((panel, index) => <PlotPanel key={panel.name} axis={axes[index]}
        {...{ left, panel, position, positions, choose, logarithmic, width }}
        xTitle={xCaption}
        showX={index === spec.panels.length - 1} />)}
    </div>
    <div className="stem-data-selection">
      {positions.length > 1 && <label htmlFor={id + '-cursor'}>{words.plotSample} · {xTitle}</label>}
      {positions.length === 1 && <span>{words.plotSample} · {xTitle}</span>}
      <span className="stem-data-position">{position}</span>
      {positions.length > 1 && <input id={id + '-cursor'} type="range" dir="ltr" min="0" max={positions.length - 1}
        value={index} aria-valuetext={position + (spec.x.unit ? ' ' + spec.x.unit : '')}
        onChange={event => choose(Number(event.currentTarget.value))} />}
    </div>
    <dl className="stem-data-readings">
      {panels.flatMap(panel => panel.series.map(series => <div key={JSON.stringify([panel.name, series.name])}>
        <dt>{panel.name} · {series.name}</dt>
        <dd>{readValue(series, words.plotMissing)}{series.value !== null && panel.y.unit && ' ' + panel.y.unit}</dd>
      </div>))}
    </dl>
    {inputActions && <div className="stem-canvas-actions">
      <button type="button" onClick={reference}>{words.plotReference}</button>
      {notice && <span role="status" className="stem-canvas-note">{notice}</span>}
    </div>}
    <details className="stem-canvas-disclosure stem-data-source" onToggle={event => setShowData(event.currentTarget.open)}>
      <DisclosureSummary>{words.plotData}</DisclosureSummary>
      {showData && spec.panels.map(panel => <DataTable key={panel.name} caption={panel.name}
        columns={[xTitle, words.plotSeries, axisLabel(panel.y), words.plotUncertainty]}
        rows={panel.series.flatMap(series => series.samples.map(([x, y, error]) => [x, series.name, y, error ?? '—']))} />)}
    </details>
  </figure>;
}

export function DataPlotFence({ code, words, labels, inputActions }) {
  const result = useMemo(() => {
    try { return { spec: parseDataPlot(code) }; }
    catch (error) { return { error: error.message }; }
  }, [code]);
  return result.spec ? <DataPlot key={code} spec={result.spec} {...{ words, inputActions }} /> : <>
    <p role="status">{words.plotError} · {result.error}</p>
    <FenceCodeBlock lang="json" code={code} labels={labels.code} diff={false} />
  </>;
}
