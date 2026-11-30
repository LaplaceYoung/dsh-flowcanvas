import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Button, IconCloseOutlineRegular, IconPlusOutlineRegular, MarkdownText, Modal } from '@deepseek-ai/dsh-client-ui-primitives';
import { batchQuote, canvasMaterial, changeUrl, maxComments } from './board.mjs';
import { DisclosureSummary } from './disclosure.jsx';

function useBoardRead(load) {
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({});
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    setState({});
    load(controller.signal).then(value => {
      if (!controller.signal.aborted) setState({ value });
    }, () => {
      if (!controller.signal.aborted) setState({ failed: true });
    });
    return () => controller.abort();
  }, [load, retry]);
  return [state, () => setRetry(value => value + 1)];
}

async function fetchChange(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Workspace change is unavailable');
  return response.json();
}

function ChangeFiles({ sessionId, change, addMaterial, words }) {
  const url = changeUrl('summary', sessionId, change.seq);
  const load = useCallback(signal => fetchChange(url, signal), [url]);
  const [state, retry] = useBoardRead(load);
  if (state.failed) return <p role="status">{words.boardDiffUnavailable} <Button size="sm" onClick={retry}>{words.tikzRetry}</Button></p>;
  if (!state.value) return <p role="status">{words.boardLoading}</p>;
  if (!Array.isArray(state.value.files) || !state.value.files.length) return <p role="status">{words.boardEmptyDiff}</p>;
  return <ul className="stem-board-change-list">
    {state.value.files.map((file, index) => typeof file?.path === 'string' && <li key={index}>
      <Button className="stem-card-result"
        onClick={() => addMaterial({ kind: 'diff', ...change, index, path: file.path })}>
        {file.display || file.path}
      </Button>
    </li>)}
  </ul>;
}

export function BoardMaterials({ sessionId, changes, addMaterial, words }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('website');
  const [value, setValue] = useState('');
  const [turnSeq, setTurnSeq] = useState(null);
  const [notice, setNotice] = useState('');
  const change = changes.find(item => item.seq === turnSeq);
  const field = kind === 'website' ? words.boardWebsiteUrl : words.boardFilePath;
  function add(material) {
    setOpen(false);
    addMaterial(material);
  }
  function submit(event) {
    event.preventDefault();
    const result = canvasMaterial.safeParse(kind === 'website' ? { kind, url: value } : { kind, path: value });
    if (!result.success) {
      setNotice(kind === 'website' ? words.boardUrlError : words.boardFileError);
      return;
    }
    add(result.data);
    setValue('');
    setNotice('');
  }
  return <>
    <Button variant="primary" className="stem-board-control" aria-haspopup="dialog" onClick={() => setOpen(true)}
      icon={<IconPlusOutlineRegular aria-hidden="true" />}>{words.boardAdd}</Button>
    <Modal {...{ open }} onClose={() => setOpen(false)} title={words.boardAdd} closeLabel={words.boardClose}>
      <form className="stem-board-material-form" onSubmit={submit}>
        <label>{words.boardMaterial}
          <select className="stem-board-field" value={kind} onChange={event => {
            setKind(event.currentTarget.value);
            setNotice('');
            setValue('');
          }}>
            <option value="website">{words.boardWebsite}</option>
            <option value="file">{words.boardFile}</option>
            <option value="diff">{words.boardDiff}</option>
          </select>
        </label>
        {kind !== 'diff' && <>
          <label>{field}
            <input className="stem-board-field" value={value} aria-invalid={!!notice || undefined}
              placeholder={kind === 'website' ? 'https://…' : undefined} maxLength={kind === 'website' ? 2048 : 1024}
              onChange={event => { setValue(event.currentTarget.value); setNotice(''); }} required />
          </label>
          {notice && <p role="status">{notice}</p>}
          <div className="stem-board-form-actions"><Button variant="primary" type="submit" className="stem-board-control"
            disabled={!value.trim()}>{words.boardAdd}</Button></div>
        </>}
      </form>
      {kind === 'diff' && (changes.length ? <div className="stem-board-material-form stem-board-change-picker">
        <label>{words.boardTurn}
          <select className="stem-board-field" value={turnSeq ?? ''} onChange={event => setTurnSeq(Number(event.currentTarget.value))}>
            <option value="" disabled>{words.boardSelectTurn}</option>
            {changes.map(({ turn, seq }) => <option key={seq} value={seq}>{words.boardTurn} {turn}</option>)}
          </select>
        </label>
        {change && <ChangeFiles key={change.seq} {...{ change, sessionId, words }} addMaterial={add} />}
      </div> : <p>{words.boardNoDiff}</p>)}
    </Modal>
  </>;
}

function DiffPreview({ value, words }) {
  if (value.kind !== 'text' || !Array.isArray(value.hunks)) return <p role="status">{words.boardDiffUnavailable}</p>;
  if (!value.hunks.length) return <p>{words.boardEmptyDiff}</p>;
  return <div className="stem-board-diff">
    {value.coarse && <p>{words.boardCoarseDiff}</p>}
    {value.hunks.map((hunk, index) => {
      let oldLine = hunk.oldStart;
      let newLine = hunk.newStart;
      return <pre key={index}>
        {hunk.lines.slice(0, 400).map((line, row) => {
          const op = line[0];
          const old = op === '+' ? '' : oldLine++;
          const next = op === '-' ? '' : newLine++;
          return <code key={row} data-diff-op={op} data-board-line={`-${old || '–'} +${next || '–'}`}>
            <span aria-hidden="true">{old}</span><span aria-hidden="true">{next}</span><span>{line}</span>
          </code>;
        })}
        {hunk.lines.length > 400 && <span>…</span>}
      </pre>;
    })}
  </div>;
}

const fileTypes = new Map([['pdf', 'application/pdf'], ['png', 'image/png'], ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'], ['webp', 'image/webp'], ['gif', 'image/gif']]);

function FileMedia({ value, type, title, words }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const address = URL.createObjectURL(new Blob([value.data], { type }));
    setUrl(address);
    return () => URL.revokeObjectURL(address);
  }, [type, value]);
  if (!url) return null;
  return type === 'application/pdf' ? <>
    <p><a href={url} download={title.split(/[\\/]/).at(-1)}>{words.boardDownloadPdf}</a></p>
    <iframe className="stem-board-pdf" src={url} title={title} />
  </> : <img className="stem-board-image" src={url} alt={title} />;
}

export function BoardMaterial({ material, readFile, readBytes, labels, words, sessionId, onSelection, target }) {
  const { kind, path, seq, index } = material;
  const [offset, setOffset] = useState(1);
  const type = kind === 'file' ? fileTypes.get(path.split('.').at(-1).toLowerCase()) : undefined;
  const [markRegion, setMarkRegion] = useState(false);
  const [pin, setPin] = useState(null);
  const id = useId();
  const content = useRef(null);
  const fileLoader = type ? readBytes : readFile;
  const load = useCallback(async signal => {
    if (kind === 'diff') return fetchChange(changeUrl('diff', sessionId, seq, index), signal);
    const result = await fileLoader(path, offset, signal);
    if (!result.ok || (type && (!result.value.eof || !(result.value.data instanceof Uint8Array)))) {
      throw new Error('File is unavailable');
    }
    return result.value;
  }, [kind, sessionId, seq, index, fileLoader, path, offset, type]);
  const canLoad = kind === 'diff' || (kind === 'file' && fileLoader);
  const [state, retry] = useBoardRead(canLoad ? load : null);
  const targetLines = target?.selection?.lines;
  const shownPin = pin?.target === target ? pin?.point : target?.selection?.region;
  useEffect(() => {
    if (kind === 'file' && targetLines && /^\d+/.test(targetLines)) setOffset(Number(targetLines.match(/^\d+/)[0]));
  }, [kind, target, targetLines]);
  useEffect(() => {
    const selection = target?.selection;
    if (!selection?.lines || !content.current || (selection.version && state.value?.version !== selection.version)) return;
    const start = selection.lines.split(' → ')[0];
    const line = content.current.querySelector('[data-board-line="' + CSS.escape(start) + '"]');
    line?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    line?.setAttribute('data-board-target', '');
    return () => line?.removeAttribute('data-board-target');
  }, [target, state.value]);
  function mark(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    const point = event.detail === 0 ? [.5, .5] : [
      Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    ].map(coordinate => Number(coordinate.toFixed(3)));
    setPin({ target, point });
    setMarkRegion(false);
    onSelection({ region: point });
  }
  function capture(event) {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !event.currentTarget.contains(selection.anchorNode) ||
      !event.currentTarget.contains(selection.focusNode)) return;
    const range = selection.getRangeAt(0);
    const line = node => (node.nodeType === 1 ? node : node.parentElement)?.closest('[data-board-line]')?.dataset.boardLine;
    const start = line(range.startContainer);
    const end = line(range.endContainer);
    const excerpt = selection.toString().trim().slice(0, 1200);
    if (excerpt) onSelection({ excerpt, ...(start && { lines: end && start !== end ? start + ' → ' + end : start }),
      ...(state.value?.version && { version: state.value.version }) });
  }
  if (kind === 'website') return <>
    <div className="stem-canvas-actions">
      <a href={material.url} target="_blank" rel="noopener noreferrer">{words.boardOpenWebsite}</a>
      <button type="button" aria-pressed={markRegion} aria-controls={id} onClick={() => setMarkRegion(value => !value)}>{words.boardMarkRegion}</button>
    </div>
    <div className="stem-board-website" id={id}>
      <iframe src={material.url} title={material.url} sandbox="allow-scripts allow-forms" referrerPolicy="no-referrer" />
      {markRegion && <button type="button" className="stem-board-mark-region" aria-label={words.boardChooseRegion} onClick={mark} />}
      {shownPin && <span aria-hidden="true" className="stem-board-pin"
        style={{ left: shownPin[0] * 100 + '%', top: shownPin[1] * 100 + '%' }} />}
    </div>
  </>;
  if (!canLoad || state.failed) return <div className="stem-canvas-actions">
    <span role="status">{kind === 'file' ? words.boardFileUnavailable : words.boardDiffUnavailable}</span>
    {canLoad && <button type="button" onClick={retry}>{words.tikzRetry}</button>}
  </div>;
  if (!state.value) return <p role="status">{words.boardLoading}</p>;
  if (type) return <FileMedia value={state.value} {...{ type, words }} title={path} />;
  return <div ref={content} onMouseUp={capture} onKeyUp={capture}>
    {target?.selection?.version && target.selection.version !== state.value.version && <p role="status">{words.boardVersionChanged}</p>}
    {kind === 'diff' ? <DiffPreview value={state.value} words={words} />
      : /\.(md|markdown)$/i.test(material.path)
        ? <MarkdownText text={state.value.text} labels={labels} omitHtml />
        : <pre className="stem-board-code">{state.value.text.split('\n').map((line, index) =>
          <code key={index} data-board-line={state.value.offset + index}><span aria-hidden="true">{state.value.offset + index}</span>{line || ' '}</code>)}
        </pre>}
    {kind === 'file' && (offset > 1 || !state.value.eof) && <div className="stem-canvas-actions">
      <button type="button" disabled={offset === 1} onClick={() => { onSelection(undefined); setOffset(1); }}>{words.boardFirstPage}</button>
      <span className="stem-canvas-note">{words.boardFileLines} {offset}–{offset + Math.max(0, state.value.lines - 1)}</span>
      <button type="button" disabled={state.value.eof}
        onClick={() => { onSelection(undefined); setOffset(offset + state.value.lines); }}>{words.boardNextPage}</button>
    </div>}
  </div>;
}

export function PaneComment({ source, title, selection, setSelection, addComment, reference, words, full }) {
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');
  return <details className="stem-board-comment-editor">
    <DisclosureSummary>{words.boardAddComment}</DisclosureSummary>
    <form onSubmit={event => {
      event.preventDefault();
      if (!text.trim()) return;
      addComment({ title, source, selection, text });
      setText('');
      setSelection(undefined);
      setNotice(words.boardCommentSaved);
    }}>
      {selection && <div className="stem-canvas-actions">
        <span className="stem-canvas-note">{selection.excerpt || words.boardMarkedRegion}</span>
        <button type="button" onClick={() => setSelection(undefined)}>{words.boardClearTarget}</button>
      </div>}
      <textarea aria-label={words.boardComment} value={text} onChange={event => setText(event.currentTarget.value)}
        maxLength={1600} rows={2} required />
      <div className="stem-canvas-actions">
        <Button size="sm" variant="primary" className="stem-board-control"
          type="submit" disabled={!text.trim() || full}>{words.boardSaveComment}</Button>
        {reference && <Button size="sm" variant="outline" className="stem-board-control" disabled={!text.trim()} onClick={() => {
          setNotice(reference([{ title, source, selection, text: text.trim() }]));
        }}>{words.boardQuoteComment}</Button>}
      </div>
      <p className="stem-canvas-note" role="status">{full ? words.boardCommentLimit : notice}</p>
    </form>
  </details>;
}

export function BoardComments({ id, open, close, onKeyDown, comments, remove, edit, reopen, reference, words }) {
  const [excluded, setExcluded] = useState(() => new Set());
  const [editing, setEditing] = useState(null);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');
  const selected = comments.filter(comment => !excluded.has(comment.id));
  if (!open) return null;
  return <section className="stem-board-drawer stem-board-comments" id={id} aria-labelledby={id + '-title'} tabIndex={-1} onKeyDown={onKeyDown}>
    <div className="stem-board-drawer-head">
      <h2 id={id + '-title'}>{words.boardComments}</h2>
      <Button size="sm" className="stem-board-control stem-board-icon" aria-label={words.boardClose} title={words.boardClose}
        onClick={close}><IconCloseOutlineRegular size={14} aria-hidden="true" /></Button>
    </div>
    {comments.length === 0 ? <p className="stem-canvas-note">{words.boardEmptyComments}</p> : <>
      <ul>{comments.map(comment => <li key={comment.id} className="stem-board-comment">
        <label><input type="checkbox" checked={!excluded.has(comment.id)} onChange={event => {
          const checked = event.currentTarget.checked;
          setExcluded(current => {
            const next = new Set(current);
            if (checked) next.delete(comment.id);
            else next.add(comment.id);
            return next;
          });
        }} /> {comment.title}</label>
        {editing === comment.id ? <form onSubmit={event => {
          event.preventDefault();
          if (!text.trim()) return;
          edit(comment.id, text);
          setEditing(null);
        }}>
          <textarea aria-label={words.boardComment} maxLength={1600} value={text} onChange={event => setText(event.currentTarget.value)} required />
          <div className="stem-canvas-actions">
            <button type="submit">{words.boardSaveComment}</button>
            <button type="button" onClick={() => setEditing(null)}>{words.boardCancel}</button>
          </div>
        </form> : <p>{comment.text}</p>}
        {comment.selection?.excerpt && <blockquote>{comment.selection.excerpt}</blockquote>}
        <div className="stem-canvas-actions">
          <button type="button" onClick={() => reopen(comment)}>{words.boardLocateComment}</button>
          <button type="button" onClick={() => { setEditing(comment.id); setText(comment.text); }}>{words.boardEditComment}</button>
          <button type="button" onClick={() => remove(comment.id)}>{words.boardRemoveComment}</button>
        </div>
      </li>)}</ul>
      {reference && <div className="stem-canvas-actions">
        <Button variant="primary" className="stem-board-control" disabled={!selected.length} onClick={() => setNotice(reference(selected))}>
          {`${words.boardQuoteBatch}\u00a0(${selected.length})`}
        </Button>
      </div>}
    </>}
    <p className="stem-canvas-note" role="status">{notice}</p>
  </section>;
}

export function referenceComments(comments, inputActions, words) {
  const quote = batchQuote(comments, words.boardComments, words.boardNoComments, words.boardBatchLimit);
  if (quote.error) return quote.error;
  return inputActions.insertQuote(quote.text, quote.summary) ? words.drafted : words.tryAgain;
}

export function BoardPane({ source, title, material, preview, addComment, reference, comments, ...props }) {
  const [selection, setSelection] = useState(undefined);
  return <div className="stem-workspace-body">
    {material ? <BoardMaterial {...props} material={material} onSelection={setSelection} /> : preview}
    {source && <PaneComment {...{ source, title, selection, setSelection, addComment, reference }}
      words={props.words} full={comments >= maxComments} />}
  </div>;
}
