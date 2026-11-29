import { useId, useState } from 'react';
import { Widget } from './widget.jsx';

export function RevisionSummary({ version, words }) {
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

export function RevisionComparison({ version, base, initialValues, words, copyToWorkspace, children }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  return <>
    <div className="stem-canvas-actions">
      <button type="button" aria-expanded={expanded} aria-controls={id}
        onClick={() => setExpanded(current => !current)}>{expanded ? words.hideComparison : words.showComparison}</button>
      {children}
    </div>
    <div id={id} className="stem-canvas-comparison" hidden={!expanded}>
      {expanded && <ComparisonPreviews {...{ version, base, initialValues, words, copyToWorkspace }} />}
    </div>
  </>;
}
