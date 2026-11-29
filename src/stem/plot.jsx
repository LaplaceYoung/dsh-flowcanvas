import { useState } from 'react';
import { numberLabel } from './models.mjs';

const colors = ['#428ac1', '#ce7540', '#378d75', '#9a63cc', '#c25175', '#7a8328'];

function extent(values) {
  const lower = Math.min(...values);
  const upper = Math.max(...values);
  if (lower !== upper) return [lower, upper];
  const padding = Math.abs(lower) * 0.1 || 1;
  return [lower - padding, upper + padding];
}

function sample(points, x) {
  if (x < points[0][0] || x > points.at(-1)[0]) return undefined;
  let i = 0;
  while (i + 1 < points.length && points[i + 1][0] <= x) i += 1;
  const [x0, y0] = points[i];
  const next = points[i + 1];
  return next ? y0 + (next[1] - y0) * (x - x0) / (next[0] - x0) : y0;
}

export function Plot({ traces, x, y, scale = 'linear', marker, words, cursor = true }) {
  const [position, setPosition] = useState(null);
  const points = traces.flatMap(trace => trace.points);
  const log = scale === 'log';
  const xTransform = log ? Math.log10 : value => value;
  const xInverse = log ? value => 10 ** value : value => value;
  const [xmin, xmax] = extent(points.map(([time]) => xTransform(time)));
  const [ymin, ymax] = extent(points.map(([, value]) => value));
  const left = 72, right = 575, top = 15, bottom = 143;
  const px = value => left + (right - left) * ((xTransform(value) - xmin) / (xmax - xmin));
  const py = value => bottom - (bottom - top) * ((value - ymin) / (ymax - ymin));
  const cursorX = position === null ? null : xInverse(xmin + position / 1000 * (xmax - xmin));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return <div className="stem-plot">
    <div className="stem-scroll">
      <svg className="stem-svg" style={{ minWidth: 330 }} viewBox="0 0 600 187" role={marker?.onSelect ? 'group' : 'img'} aria-label={`${y} / ${x}`}>
        <g fontSize="11" fontFamily="ui-monospace, monospace" fill="currentColor">
          {ticks.map((tick, index) => {
            const gx = left + tick * (right - left), gy = bottom - tick * (bottom - top);
            return <g key={index}>
              <path d={`M${left} ${gy}H${right}M${gx} ${top}V${bottom}`} fill="none" stroke="currentColor" opacity=".15" />
              <text x={left - 7} y={gy + 4} textAnchor="end">{numberLabel(ymin + tick * (ymax - ymin))}</text>
              <text x={gx} y={bottom + 16} textAnchor="middle">{numberLabel(xInverse(xmin + tick * (xmax - xmin)))}</text>
            </g>;
          })}
          <path d={`M${left} ${top}V${bottom}H${right}`} fill="none" stroke="currentColor" opacity=".55" />
          <text x={(left + right) / 2} y="181" textAnchor="middle">{x}</text>
          <text x="12" y={(top + bottom) / 2} textAnchor="middle" transform={`rotate(-90 12 ${(top + bottom) / 2})`}>{y}</text>
          {traces.map((trace, index) =>
            <polyline key={index} points={trace.points.map(([time, value]) => `${px(time)},${py(value)}`).join(' ')}
              stroke={colors[index]} fill="none" strokeWidth="2" strokeLinejoin="round" />)}
          {marker && <g>
            <path d={`M${px(marker.x)} ${top}V${bottom}`} stroke="currentColor" opacity=".47" strokeDasharray="4 3" />
            <circle cx={px(marker.x)} cy={py(marker.y)} r="4" fill="currentColor"><title>{marker.name}</title></circle>
            {marker.onSelect && <circle className="stem-select-point" cx={px(marker.x)} cy={py(marker.y)} r="14"
              role="button" tabIndex={0} aria-label={marker.name} onClick={marker.onSelect}
              onKeyDown={event => {
                if (!['Enter', ' '].includes(event.key)) return;
                event.preventDefault();
                marker.onSelect();
              }} />}
          </g>}
          {cursorX !== null && <path d={`M${px(cursorX)} ${top}V${bottom}`} stroke="currentColor" opacity=".65" />}
        </g>
      </svg>
    </div>
    <div className="stem-legend">
      {traces.map((trace, index) => <span key={index} style={{ '--trace-color': colors[index] }}>{trace.name}</span>)}
      {marker && <small>{marker.name}</small>}
    </div>
    {cursor && <label className="stem-slider">
      {words.cursor}
      <input type="range" min="0" max="1000" value={position ?? 0}
        onKeyDown={() => setPosition(value => value ?? 0)}
        onChange={event => setPosition(Number(event.currentTarget.value))} />
      <output>{cursorX === null ? '—' : numberLabel(cursorX)}</output>
    </label>}
    {cursorX !== null && <div className="stem-readout">{traces.map((trace, index) => {
      const value = sample(trace.points, cursorX);
      return <span key={index}>{trace.name} {value === undefined ? '—' : numberLabel(value)}</span>;
    })}</div>}
  </div>;
}
