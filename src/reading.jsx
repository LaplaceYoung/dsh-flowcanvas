import { useMemo, useState } from 'react';
import { FenceMathBlock, MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives';
import { DisclosureSummary } from './disclosure.jsx';
import { searchReading } from './reading.mjs';

export function DisplayEquation({ code }) {
  return <div className="stem-reading-equation"><FenceMathBlock code={code} /></div>;
}

export function Formula({ title, tex, note, labels }) {
  return <figure className="stem-reading-formula">
    <figcaption>{title}</figcaption>
    {tex.map((code, index) => <DisplayEquation key={index} code={code} />)}
    {note && <MarkdownText text={note} labels={labels} omitHtml />}
  </figure>;
}

export function MessageSearch({ rows, jump, words }) {
  const [query, setQuery] = useState('');
  const matches = useMemo(() => searchReading(rows, query), [rows, query]);
  return <details className="stem-object-directory stem-message-search">
    <DisclosureSummary>{words.findMessages}</DisclosureSummary>
    <label>
      <span>{words.searchLoaded}</span>
      <input type="search" value={query} maxLength={120} onChange={event => setQuery(event.currentTarget.value)} />
    </label>
    {matches.length > 0 ? <ul className="stem-canvas-actions">
      {matches.map(({ row, before, matched, after }) => <li key={row.id}>
        <button type="button" onClick={() => jump(row.seq)}>
          <span className="stem-canvas-note">{row.role === 'user' ? words.user : words.assistant}</span>
          <span>{before}<mark>{matched}</mark>{after}</span>
        </button>
      </li>)}
    </ul> : query.trim() && <p className="stem-canvas-note" role="status">{words.noMessagesMatched}</p>}
  </details>;
}
