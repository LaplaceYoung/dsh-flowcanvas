import { useId, useState } from 'react';
import { Widget } from './widget.jsx';
import { TikzFigure } from './tikz.jsx';

export function RevisionSummary({ version, words }) {
  if (version.renderer === 'tikz') return <>
    <h3>{version.title}</h3>
    <p className="stem-canvas-note">{words.tikzRevision}</p>
  </>;
  const { maxWidthPx, paddingBlockPx } = version.changes.at(-1);
  return <>
    <h3>{version.title} · {version.props.targets[version.target]}</h3>
    <p className="stem-canvas-note">{words.maxWidth} {maxWidthPx} px · {words.verticalPadding} {paddingBlockPx} px</p>
  </>;
}

function ComparisonPreview({ version, label, width, initialValues, copyToWorkspace, words }) {
  const [values, setValues] = useState(initialValues);
  const title = label + ' · ' + version.title;
  return <section className="stem-canvas-comparison-preview">
    <h4>{label} <code>{version.id}</code></h4>
    <Widget {...version.props} {...{ title, width, values }} changes={version.changes}
      onValue={(name, value) => setValues(current =>
        current?.[name] === value ? current : { ...current, [name]: value })} />
    <div className="stem-canvas-actions">
      <button type="button" aria-label={words.copyToWorkspace + ' · ' + label}
        onClick={() => copyToWorkspace(version.id, { ...values, '@preview-width': width })}>{words.copyToWorkspace}</button>
    </div>
  </section>;
}

function ComparisonPreviews({ version, base, initialValues, words, copyToWorkspace }) {
  const { maxWidthPx } = version.changes.at(-1);
  const within = Math.min(360, maxWidthPx);
  const outside = maxWidthPx + 1;
  const [width, setWidth] = useState(within);
  return <>
    <label className="stem-canvas-comparison-width">{words.previewWidth}
      <select value={width} onChange={event => setWidth(Number(event.currentTarget.value))}>
        <option value={within}>{within} px</option>
        <option value={outside}>{outside} px</option>
      </select>
    </label>
    <div className="stem-canvas-comparison-grid">
      <ComparisonPreview version={base} label={words.baseVersion} {...{ width, initialValues, copyToWorkspace, words }} />
      <ComparisonPreview version={version} label={words.candidateVersion} {...{ width, initialValues, copyToWorkspace, words }} />
    </div>
  </>;
}

function TikzComparison({ base, version, labels, words, copyToWorkspace, markReady }) {
  return <div className="stem-canvas-comparison-grid">
    {[[base, words.baseVersion], [version, words.candidateVersion]].map(([figure, label]) =>
      <section className="stem-canvas-comparison-preview" key={figure.id}>
        <h4>{label} <code>{figure.id}</code></h4>
        <TikzFigure code={figure.props.source} description={label + ' · ' + figure.summary}
          {...{ labels, words }} onReady={figure === version ? markReady : undefined} />
        <div className="stem-canvas-actions">
          <button type="button" aria-label={words.copyToWorkspace + ' · ' + label}
            onClick={() => copyToWorkspace(figure.id)}>{words.copyToWorkspace}</button>
        </div>
      </section>)}
  </div>;
}

export function RevisionComparison({ version, base, initialValues, words, labels, copyToWorkspace, children }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [ready, setReady] = useState(false);
  const tikz = version.renderer === 'tikz';
  return <>
    <div className="stem-canvas-actions">
      <button type="button" aria-expanded={expanded} aria-controls={id}
        onClick={() => setExpanded(current => !current)}>{expanded ? words.hideComparison : words.showComparison}</button>
      {children(!tikz || ready)}
    </div>
    <div id={id} className="stem-canvas-comparison" hidden={!expanded}>
      {expanded && (tikz
        ? <TikzComparison {...{ version, base, labels, words, copyToWorkspace }} markReady={() => setReady(true)} />
        : <ComparisonPreviews {...{ version, base, initialValues, words, copyToWorkspace }} />)}
    </div>
  </>;
}
