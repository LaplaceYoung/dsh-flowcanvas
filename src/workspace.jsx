import { useEffect, useRef, useState } from 'react';
import { Button, IconCloseOutlineRegular, IconSearchOutlineRegular, Modal } from '@deepseek-ai/dsh-client-ui-primitives';
import { DisclosureSummary } from './disclosure.jsx';
import { findPanes, fitCamera, home, workspaceMaxZoom, workspaceMinZoom, zoomCamera } from './workspace.mjs';
import { ConnectionLines, Links } from './links.jsx';

function CardNavigator({ panes, current, locate, words }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const visible = findPanes(panes, query);
  function choose(pane) {
    setOpen(false);
    locate(pane);
  }
  return <>
    <Button size="sm" className="stem-board-control" disabled={!panes.length} aria-haspopup="dialog"
      icon={<IconSearchOutlineRegular aria-hidden="true" />} onClick={() => {
        setQuery('');
        setOpen(true);
      }}>{words.findCards}</Button>
    <Modal {...{ open }} onClose={() => setOpen(false)} title={words.findCards} closeLabel={words.boardClose}>
      <div className="stem-card-navigator">
        <form onSubmit={event => {
          event.preventDefault();
          if (visible.length) choose(visible[0]);
        }}>
          <input className="stem-board-field" type="search" value={query} aria-label={words.searchCards}
            placeholder={words.searchCards} onChange={event => setQuery(event.currentTarget.value)}
            data-modal-autofocus={globalThis.matchMedia?.('(pointer: fine)').matches ? '' : undefined} />
        </form>
        {visible.length ? <ul>{visible.map(pane => <li key={pane.id}>
          <Button className="stem-card-result" aria-current={current === pane.id ? 'true' : undefined}
            onClick={() => choose(pane)}>
            <span>{pane.label}</span>
            <small>{pane.kindLabel}</small>
          </Button>
        </li>)}</ul> : <p role="status">{words.noCardsMatched}</p>}
      </div>
    </Modal>
  </>;
}

function Organize({ panes, groups, selection, choose, fit, arrange, addGroup, deleteGroup, words }) {
  const [title, setTitle] = useState('');
  const summary = useRef(null);
  const titleInput = useRef(null);
  const multiple = selection.size > 1;
  return <details className="stem-workspace-organize">
    <DisclosureSummary summaryRef={summary}>{words.organize}</DisclosureSummary>
    <ul aria-label={words.workspaceObjects}>
      {panes.map(pane => <li key={pane.id}><label>
        <input type="checkbox" checked={selection.has(pane.id)} onChange={event => {
          const next = new Set(selection);
          if (event.currentTarget.checked) next.add(pane.id);
          else next.delete(pane.id);
          choose(next);
        }} />{pane.label}
      </label></li>)}
    </ul>
    {selection.size > 0 && <div className="stem-canvas-actions">
      <button type="button" onClick={() => fit()}>{words.fitSelection}</button>
      <button type="button" onClick={() => {
        choose(new Set());
        summary.current.focus();
      }}>{words.clearSelection}</button>
    </div>}
    {multiple && <>
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => arrange('align-left')}>{words.alignLeft}</button>
        <button type="button" onClick={() => arrange('align-top')}>{words.alignTop}</button>
        <button type="button" onClick={() => arrange('row')}>{words.arrangeRow}</button>
        <button type="button" onClick={() => arrange('column')}>{words.arrangeColumn}</button>
      </div>
      <form className="stem-canvas-actions" onSubmit={event => {
        event.preventDefault();
        if (!title.trim()) return;
        addGroup(title);
        setTitle('');
        titleInput.current.focus();
      }}>
        <input ref={titleInput} aria-label={words.groupName} placeholder={words.groupName} value={title} maxLength={60}
          onChange={event => setTitle(event.currentTarget.value)} />
        <button type="submit" disabled={!title.trim()}>{words.saveGroup}</button>
      </form>
    </>}
    {groups.length > 0 && <ul aria-label={words.savedGroups}>
      {groups.map(group => <li className="stem-canvas-actions" key={group.id}>
        <button type="button" onClick={() => {
          const members = new Set(group.members);
          choose(members);
          fit(members);
        }}>{group.title} ({group.members.length})</button>
        <button type="button" aria-label={words.removeGroup + ' · ' + group.title}
          onClick={() => {
            deleteGroup(group.id);
            summary.current.focus();
          }}>{words.removeGroup}</button>
      </li>)}
    </ul>}
  </details>;
}

export function Workspace({ panes, camera, groups, links, focusedId, setFocusedId, words, updateCamera, move, resize, arrange, addGroup, deleteGroup, addLink, deleteLink, referenceLink, openLinkEndpoint, closePane, renderPane, tools, drawer }) {
  const area = useRef(null);
  const backdrop = useRef(null);
  const world = useRef(null);
  const find = useRef(null);
  const drag = useRef(null);
  const [offset, setOffset] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const positions = new Map(panes.map(pane => [pane.id, pane]));
  const selection = new Set([...selectedIds].filter(id => positions.has(id)));
  const visibleLinks = links.filter(link => positions.has(link.from) && positions.has(link.to));
  const focused = panes.find(pane => pane.id === focusedId) ?? panes.at(-1);
  const zoomLabel = (camera.zoom < .01 ? (camera.zoom * 100).toFixed(1) : Math.round(camera.zoom * 100)) + '%';
  const shownCamera = offset?.camera ? {
    ...camera, x: camera.x + offset.x, y: camera.y + offset.y,
  } : camera;
  const movedPositions = offset && !offset.camera ? new Map(panes.map(pane => [pane.id, offset.members.has(pane.id)
    ? { ...pane, x: pane.x + offset.x / camera.zoom, y: pane.y + offset.y / camera.zoom } : pane])) : positions;
  useEffect(() => {
    const surface = backdrop.current;
    function wheel(event) {
      event.preventDefault();
      if (drag.current) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? surface.clientHeight : 1;
      const dx = event.deltaX * unit;
      const dy = event.deltaY * unit;
      if (event.ctrlKey || event.metaKey) {
        const rect = surface.getBoundingClientRect();
        const x = event.clientX - rect.left, y = event.clientY - rect.top;
        updateCamera(current => zoomCamera(current, current.zoom * Math.exp(-dy * .004), x, y));
      } else {
        updateCamera(current => ({
          ...current, x: current.x - (event.shiftKey && !dx ? dy : dx), y: current.y - (event.shiftKey && !dx ? 0 : dy),
        }));
      }
    }
    surface.addEventListener('wheel', wheel, { passive: false });
    return () => surface.removeEventListener('wheel', wheel);
  }, [updateCamera]);
  function start(event, id) {
    if (event.button !== 0 || !event.isPrimary) return;
    if (id) setFocusedId(id);
    else area.current.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { camera: !id, members: selection.has(id) ? selection : new Set([id]), x: event.clientX, y: event.clientY };
  }
  function delta(event) {
    const active = drag.current;
    if (!active) return null;
    return { ...active, x: event.clientX - active.x, y: event.clientY - active.y };
  }
  function end(event) {
    const final = delta(event);
    drag.current = null;
    setOffset(null);
    if (!final || (!final.x && !final.y)) return;
    if (final.camera) updateCamera(current => ({ ...current, x: current.x + final.x, y: current.y + final.y }));
    else move(final.members, final.x / camera.zoom, final.y / camera.zoom);
  }
  const dragActions = {
    onPointerMove: event => { if (drag.current) setOffset(delta(event)); },
    onPointerUp: end,
    onLostPointerCapture: () => { drag.current = null; setOffset(null); },
  };
  function zoom(multiplier) {
    const { clientWidth, clientHeight } = area.current;
    updateCamera(current => zoomCamera(current, current.zoom * multiplier, clientWidth / 2, clientHeight / 2));
  }
  function locate(pane) {
    setFocusedId(pane.id);
    fit(new Set([pane.id]));
    requestAnimationFrame(() => paneHandle(pane.id)?.focus({ preventScroll: true }));
  }
  function paneHandle(id) {
    return world.current?.querySelector('[data-pane-id="' + CSS.escape(id) + '"] .stem-workspace-handle');
  }
  function measure() {
    return new Map(Array.from(world.current.querySelectorAll(':scope > [data-pane-id]'), element => [element.dataset.paneId, {
      width: element.offsetWidth, height: element.offsetHeight,
    }]));
  }
  function fit(ids) {
    const targets = ids ? panes.filter(pane => ids.has(pane.id)) : panes;
    const next = fitCamera(targets, measure(), area.current);
    if (next) updateCamera(() => next);
  }
  function pressCanvas(event) {
    if (event.target !== event.currentTarget || event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? 240 : 64;
    const direction = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
    if (direction) {
      updateCamera(current => ({ ...current, x: current.x + direction[0], y: current.y + direction[1] }));
    } else if (event.key === '+' || event.key === '=') zoom(1.2);
    else if (event.key === '-') zoom(1 / 1.2);
    else if (event.key === 'Home') updateCamera(() => home);
    else return;
    event.preventDefault();
  }
  function pressHandle(event, pane) {
    const directions = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    setFocusedId(pane.id);
    move(selection.has(pane.id) ? selection : new Set([pane.id]), ...direction);
  }
  return <aside className="stem-workspace" aria-label={words.workspace}>
    <div className="stem-workspace-toolbar">
      {tools}
      <div className="stem-workspace-navigation" ref={find}>
        <CardNavigator {...{ panes, locate, words }} current={focused?.id} />
        <Button size="sm" className="stem-board-control" disabled={!panes.length} onClick={() => fit()}>{words.fitPanes}</Button>
      </div>
      <div className="stem-workspace-zoom" role="group" aria-label={words.boardZoom}>
        <Button size="sm" className="stem-board-control" disabled={camera.zoom <= workspaceMinZoom}
          onClick={() => zoom(1 / 1.2)} aria-label={words.zoomOut} title={words.zoomOut}>−</Button>
        <Button size="sm" className="stem-board-control" onClick={() => updateCamera(() => home)} title={words.resetView}
          aria-label={words.resetView + ' · ' + zoomLabel}>{zoomLabel}</Button>
        <Button size="sm" className="stem-board-control" disabled={camera.zoom >= workspaceMaxZoom}
          onClick={() => zoom(1.2)} aria-label={words.zoomIn} title={words.zoomIn}>+</Button>
      </div>
      {panes.length > 0 && <Organize {...{ panes, groups, selection, words, deleteGroup }}
        choose={setSelectedIds} fit={(ids = selection) => fit(ids)}
        arrange={arrangement => arrange(selection, arrangement, measure())}
        addGroup={title => addGroup(selection, title)} />}
      {panes.length > 1 && <Links {...{ positions, fit, addLink, deleteLink, referenceLink, openLinkEndpoint, words }} links={visibleLinks}
        pending={[...selection]} select={setSelectedIds} />}
    </div>
    <div className="stem-workspace-viewport" ref={area} role="region" aria-label={words.boardNavigate} tabIndex={0} onKeyDown={pressCanvas}>
      <div className="stem-workspace-pan" ref={backdrop}
        style={{ backgroundPosition: (shownCamera.x % 20) + 'px ' + (shownCamera.y % 20) + 'px' }}
        onPointerDown={event => start(event)} {...dragActions} />
      {!panes.length && <p className="stem-workspace-empty">{words.emptyWorkspace}</p>}
      <div ref={world} className="stem-workspace-world" style={{ transform: 'translate(' + shownCamera.x + 'px,' +
        shownCamera.y + 'px) scale(' + shownCamera.zoom + ')' }}>
        {visibleLinks.length > 0 && <ConnectionLines links={visibleLinks} positions={movedPositions} />}
        {panes.map(pane => {
          const { x, y } = movedPositions.get(pane.id);
          return <section key={pane.id} aria-label={pane.label} className="stem-workspace-pane" data-pane-id={pane.id}
            data-selected={selection.has(pane.id) || undefined} data-wide={pane.wide || undefined}
            data-focused={focused?.id === pane.id || undefined}
            style={{ transform: 'translate(' + x + 'px,' + y + 'px)', zIndex: focused?.id === pane.id ? 1 : undefined }}>
            <header className="stem-workspace-pane-head">
              <button className="stem-workspace-handle" type="button" title={words.movePane} aria-label={pane.label}
                onClick={() => setFocusedId(pane.id)} onKeyDown={event => pressHandle(event, pane)}
                onPointerDown={event => start(event, pane.id)} {...dragActions}>
                <small>{pane.kindLabel}</small><span>{pane.label}</span>
              </button>
              <div className="stem-workspace-pane-actions">
              <Button size="sm" className="stem-workspace-size stem-board-control"
                onClick={() => resize(pane.id)}>{pane.wide ? words.boardNarrower : words.boardWider}</Button>
              <Button size="sm" className="stem-workspace-remove stem-board-control" aria-label={words.closePane} title={words.closePane}
                onClick={() => {
                  const next = new Set(selection);
                  next.delete(pane.id);
                  setSelectedIds(next);
                  closePane(pane.id);
                  requestAnimationFrame(() => {
                    const control = find.current?.querySelector('button:not(:disabled)') ?? area.current;
                    control?.focus({ preventScroll: true });
                  });
                }}><IconCloseOutlineRegular size={14} aria-hidden="true" /></Button>
              </div>
            </header>
            {renderPane(pane)}
          </section>;
        })}
      </div>
      {drawer}
    </div>
  </aside>;
}
