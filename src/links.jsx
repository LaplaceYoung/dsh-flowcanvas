import { useId, useRef, useState } from 'react';
import { DisclosureSummary } from './disclosure.jsx';

export function Links({ positions, links, pending, select, fit, addLink, deleteLink, referenceLink, openLinkEndpoint, words }) {
  const [title, setTitle] = useState('');
  const [notice, setNotice] = useState('');
  const [reversePair, setReversePair] = useState(null);
  const input = useRef(null);
  const summary = useRef(null);
  const pair = JSON.stringify(pending);
  const [from, to] = reversePair === pair ? [...pending].reverse() : pending;
  const existing = links.some(link => link.from === from && link.to === to);
  return <details className="stem-workspace-organize">
    <DisclosureSummary summaryRef={summary}>{words.connections}{links.length ? ' (' + links.length + ')' : ''}</DisclosureSummary>
    {pending.length === 2 ? <form onSubmit={event => {
      event.preventDefault();
      if (!title.trim() || existing) return;
      addLink(from, to, title);
      setTitle('');
      input.current.focus();
    }}>
      <p className="stem-canvas-note">{positions.get(from).label} → {positions.get(to).label}</p>
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => setReversePair(reversePair === pair ? null : pair)}>{words.reverseConnection}</button>
        <input ref={input} aria-label={words.connectionLabel} placeholder={words.connectionLabel} value={title}
          maxLength={60} onChange={event => setTitle(event.currentTarget.value)} />
        <button type="submit" disabled={!title.trim() || existing}>{words.connectObjects}</button>
      </div>
    </form> : <p className="stem-canvas-note">{words.selectPair}</p>}
    {links.length > 0 && <ul aria-label={words.connections}>{links.map(link => <li key={link.id}>
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => {
          const connected = new Set([link.from, link.to]);
          select(connected);
          fit(connected);
        }}>{link.title}</button>
        {referenceLink && <button type="button" aria-label={words.referenceConnection + ' · ' + link.title}
          onClick={() => setNotice(referenceLink(link))}>{words.referenceConnection}</button>}
        <button type="button" aria-label={words.removeConnection + ' · ' + link.title} onClick={() => {
          deleteLink(link.id);
          summary.current.focus();
        }}>{words.removeConnection}</button>
      </div>
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => openLinkEndpoint(link.from)}
          disabled={!positions.get(link.from).viewVersion}>{words.connectionSource} · {positions.get(link.from).label}</button>
        <button type="button" onClick={() => openLinkEndpoint(link.to)}
          disabled={!positions.get(link.to).viewVersion}>{words.connectionTarget} · {positions.get(link.to).label}</button>
      </div>
    </li>)}</ul>}
    {notice && <p className="stem-canvas-note" role="status">{notice}</p>}
  </details>;
}

export function ConnectionLines({ links, positions }) {
  const arrow = useId();
  return <svg className="stem-workspace-connections" aria-hidden="true">
    <defs>
      <marker id={arrow} viewBox="0 0 6 6" refX="6" refY="3" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0 0 L6 3 L0 6 Z" />
      </marker>
    </defs>
    {links.map(({ id, from, to }) => {
      const source = positions.get(from);
      const target = positions.get(to);
      const start = { x: source.x + 20, y: source.y };
      const end = { x: target.x + 34, y: target.y - 2 };
      const bend = Math.min(start.y, end.y) - 24;
      return <path key={id} d={`M${start.x} ${start.y} C${start.x} ${bend}, ${end.x} ${bend}, ${end.x} ${end.y}`}
        markerEnd={'url(#' + arrow + ')'} />;
    })}
  </svg>;
}
