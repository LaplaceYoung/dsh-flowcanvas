import { useId, useState } from 'react';
import { DisclosureSummary } from './disclosure.jsx';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { exportHistory, formatRevisionDiff } from './history.mjs';

export function ObjectDirectory({ objects, panes, jump, showPane, words }) {
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLowerCase();
  const shown = [...objects.values()].filter(([object]) => (object.title + ' ' + object.id).toLowerCase().includes(query));
  const openIds = new Set(panes.map(pane => pane.id));
  return <details className="stem-object-directory">
    <DisclosureSummary>{words.objectDirectory} ({objects.size})</DisclosureSummary>
    <label>
      <span>{words.filterObjects}</span>
      <input value={filter} maxLength={120} onChange={event => setFilter(event.currentTarget.value)} />
    </label>
    {shown.length ? <ul>{shown.map(([object]) => <li key={object.id}>
      <div className="stem-object-title">{object.title} <code>{object.id}</code></div>
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => jump(object.id)}>{words.source}</button>
        <button type="button" onClick={() => showPane(object.id)}>
          {openIds.has(object.id) ? words.locatePane : words.open}
        </button>
      </div>
    </li>)}</ul> : <p className="stem-canvas-note" role="status">{words.noMatchingObjects}</p>}
  </details>;
}

export function VersionHistory({ history, active, jump, words }) {
  function download() {
    const url = URL.createObjectURL(new Blob([exportHistory(history, active)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'flowcanvas-' + history[0].id.replace('/', '-') + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
  return <details className="stem-version-history">
    <DisclosureSummary>{words.versionHistory} ({history.length})</DisclosureSummary>
    <ol>
      {history.map(version => <li className="stem-canvas-actions" key={version.id}>
        <button type="button" onClick={() => jump(version.id)}><code>{version.id}</code></button>
        <span className="stem-canvas-note">
          {version.base ? words.revision + ' · ' + version.target + ' · ' + words.baseVersion + ' ' + version.base : words.original}
          {version.id === active && ' · ' + words.applied}
        </span>
      </li>)}
    </ol>
    <div className="stem-canvas-actions">
      <button type="button" onClick={download}>{words.downloadHistory}</button>
    </div>
  </details>;
}

export function RevisionDiff({ base, version, labels, words }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [diff, setDiff] = useState(null);
  return <div className="stem-revision-diff">
    <div className="stem-canvas-actions"><button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => {
      if (diff === null) setDiff(formatRevisionDiff(base, version));
      setExpanded(current => !current);
    }}>{expanded ? words.hideChanges : words.showChanges}</button></div>
    <div id={id} hidden={!expanded}>{expanded && (diff
      ? <FenceCodeBlock lang="diff" code={diff.slice(0, -1)} labels={labels.code} diff />
      : <p className="stem-canvas-note" role="status">{diff === '' ? words.identicalChanges : words.diffLimit}</p>)}</div>
  </div>;
}
