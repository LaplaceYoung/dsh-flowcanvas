import { useMemo, useState } from 'react';
import { labSweep, labValues } from './lab.mjs';
import { numberLabel } from './stem/models.mjs';
import { Plot } from './stem/plot.jsx';

function Control({ spec, value, change }) {
  if (spec.type === 'toggle') {
    return <label className="stem-lab-toggle"><input type="checkbox" checked={value}
      onChange={event => change(event.currentTarget.checked)} />{spec.label}</label>;
  }
  if (spec.type === 'choice') {
    return <label className="stem-lab-field">{spec.label}
      <select value={value} onChange={event => change(Number(event.currentTarget.value))}>
        {spec.options.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}
      </select>
    </label>;
  }
  return <label className="stem-lab-field">
    <span>{spec.label}{spec.unit && ` (${spec.unit})`}</span>
    <input type="range" min={spec.min} max={spec.max} step={spec.step} value={value}
      aria-valuetext={[numberLabel(value), spec.unit].filter(Boolean).join(' ')}
      onChange={event => change(Number(event.currentTarget.value))} />
    <output aria-hidden="true">{numberLabel(value)}</output>
  </label>;
}

export function Lab({ spec, words }) {
  const [inputs, setInputs] = useState({});
  const values = useMemo(() => labValues(spec, inputs), [spec, inputs]);
  const { plot } = spec;
  const points = useMemo(() => plot && labSweep(spec, inputs, values), [plot, spec, inputs, values]);
  const plotReady = points?.every(([, y]) => Number.isFinite(y));
  return <section className="stem-lab" aria-label={spec.title}>
    <div className="stem-lab-heading">
      <h3>{spec.title}</h3>
      <button type="button" onClick={() => setInputs({})} disabled={!Object.keys(inputs).length}>{words.resetLab}</button>
    </div>
    <div className="stem-lab-controls">
      {spec.controls.map(control => <Control key={control.id} spec={control}
        value={Object.hasOwn(inputs, control.id) ? inputs[control.id] : control.initial}
        change={value => setInputs(previous => ({ ...previous, [control.id]: value }))} />)}
    </div>
    <dl className="stem-lab-results">
      {spec.results.filter(result => !result.hidden).map(result => {
        const value = values.get(result.id);
        return <div key={result.id}><dt>{result.label}</dt>
          <dd>{value === undefined ? words.undefinedLab : [numberLabel(value), result.unit].filter(Boolean).join(' ')}</dd></div>;
      })}
    </dl>
    {plot && (plotReady
      ? <div className="stem-figure"><Plot traces={[{ name: spec.results.find(result => result.id === plot.result).label, points }]}
        x={plot.xLabel} y={plot.yLabel} cursor={false}
        marker={{ x: values.get(plot.input), y: values.get(plot.result), name: words.labOperatingPoint }} /></div>
      : <p className="stem-canvas-note">{words.labPlotDomain}</p>)}
  </section>;
}
