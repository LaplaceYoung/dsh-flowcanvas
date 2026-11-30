import { useRef, useState } from 'react';
import { DisclosureSummary } from './disclosure.jsx';
import { home, workspaceMinZoom } from './workspace.mjs';
import { ConnectionLines, Links } from './links.jsx';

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

export function Workspace({ panes, camera, groups, links, focusedId, setFocusedId, words, updateCamera, move, resize, arrange, addGroup, deleteGroup, addLink, deleteLink, referenceLink, openLinkEndpoint, closePane, renderPane }) {
  const area = useRef(null);
  const world = useRef(null);
  const drag = useRef(null);
  const [offset, setOffset] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const positions = new Map(panes.map(pane => [pane.id, pane]));
  const selection = new Set([...selectedIds].filter(id => positions.has(id)));
  const visibleLinks = links.filter(link => positions.has(link.from) && positions.has(link.to));
  const focused = panes.find(pane => pane.id === focusedId) ?? panes.at(-1);
  const shownCamera = offset?.camera ? {
    ...camera, x: camera.x + offset.x, y: camera.y + offset.y,
  } : camera;
  const movedPositions = offset && !offset.camera ? new Map(panes.map(pane => [pane.id, offset.members.has(pane.id)
    ? { ...pane, x: pane.x + offset.x / camera.zoom, y: pane.y + offset.y / camera.zoom } : pane])) : positions;
  function start(event, id) {
    if (event.button !== 0 || !event.isPrimary) return;
    if (id) setFocusedId(id);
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
    if (final.camera) updateCamera({ ...camera, x: camera.x + final.x, y: camera.y + final.y });
    else move(final.members, final.x / camera.zoom, final.y / camera.zoom);
  }
  const dragActions = {
    onPointerMove: event => { if (drag.current) setOffset(delta(event)); },
    onPointerUp: end,
    onLostPointerCapture: () => { drag.current = null; setOffset(null); },
  };
  function zoom(multiplier) {
    const next = Math.min(1.5, Math.max(workspaceMinZoom, camera.zoom * multiplier));
    const { clientWidth, clientHeight } = area.current;
    const cx = clientWidth / 2, cy = clientHeight / 2;
    const scale = next / camera.zoom;
    updateCamera({ zoom: next, x: cx - (cx - camera.x) * scale, y: cy - (cy - camera.y) * scale });
  }
  function locate(pane) {
    setFocusedId(pane.id);
    updateCamera({ ...camera, x: 12 - pane.x * camera.zoom, y: 12 - pane.y * camera.zoom });
  }
  function measure() {
    return new Map(Array.from(world.current.querySelectorAll(':scope > [data-pane-id]'), element => [element.dataset.paneId, {
      width: element.offsetWidth, height: element.offsetHeight,
    }]));
  }
  function fit(ids) {
    const targets = ids ? panes.filter(pane => ids.has(pane.id)) : panes;
    if (!targets.length) return;
    const sizes = measure();
    const minX = Math.min(...targets.map(pane => pane.x));
    const minY = Math.min(...targets.map(pane => pane.y));
    const width = Math.max(...targets.map(pane => pane.x + sizes.get(pane.id).width)) - minX;
    const height = Math.max(...targets.map(pane => pane.y + sizes.get(pane.id).height)) - minY;
    const viewport = area.current;
    const zoom = Math.min(1, Math.max(workspaceMinZoom,
      Math.min((viewport.clientWidth - 24) / width, (viewport.clientHeight - 24) / height)));
    updateCamera({ zoom, x: 12 - minX * zoom, y: 12 - minY * zoom });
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
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => zoom(1 / 1.2)} aria-label={words.zoomOut}>−</button>
        <button type="button" onClick={() => updateCamera(home)} aria-label={words.resetView}>{Math.round(camera.zoom * 100)}%</button>
        <button type="button" onClick={() => zoom(1.2)} aria-label={words.zoomIn}>+</button>
        {focused && <select aria-label={words.locatePane} value={focused.id} onChange={event => {
          const pane = panes.find(entry => entry.id === event.currentTarget.value);
          if (pane) locate(pane);
        }}>{panes.map(pane => <option key={pane.id} value={pane.id}>{pane.label}</option>)}</select>}
        {focused && <button type="button" onClick={() => locate(focused)}>{words.locatePane}</button>}
        {panes.length > 1 && <button type="button" onClick={() => fit()}>{words.fitPanes}</button>}
      </div>
      {panes.length > 0 && <Organize {...{ panes, groups, selection, words, deleteGroup }}
        choose={setSelectedIds} fit={(ids = selection) => fit(ids)}
        arrange={arrangement => arrange(selection, arrangement, measure())}
        addGroup={title => addGroup(selection, title)} />}
      {panes.length > 1 && <Links {...{ positions, fit, addLink, deleteLink, referenceLink, openLinkEndpoint, words }} links={visibleLinks}
        pending={[...selection]} select={setSelectedIds} />}
    </div>
    <div className="stem-workspace-viewport" ref={area}>
      <div className="stem-workspace-pan" onPointerDown={event => start(event)} {...dragActions} />
      {!panes.length && <p className="stem-workspace-empty">{words.emptyWorkspace}</p>}
      <div ref={world} className="stem-workspace-world" style={{ transform: 'translate(' + shownCamera.x + 'px,' +
        shownCamera.y + 'px) scale(' + shownCamera.zoom + ')' }}>
        {visibleLinks.length > 0 && <ConnectionLines links={visibleLinks} positions={movedPositions} />}
        {panes.map(pane => {
          const { x, y } = movedPositions.get(pane.id);
          return <section key={pane.id} aria-label={pane.label} className="stem-workspace-pane" data-pane-id={pane.id}
            data-selected={selection.has(pane.id) || undefined} data-wide={pane.wide || undefined}
            style={{ transform: 'translate(' + x + 'px,' + y + 'px)', zIndex: focused?.id === pane.id ? 1 : undefined }}>
            <header className="stem-workspace-pane-head">
              <button className="stem-workspace-handle" type="button" title={words.movePane}
                onClick={() => setFocusedId(pane.id)} onKeyDown={event => pressHandle(event, pane)}
                onPointerDown={event => start(event, pane.id)} {...dragActions}>{pane.label}</button>
              <div className="stem-workspace-pane-actions">
              <button type="button" className="stem-workspace-size" onClick={() => resize(pane.id)}>{pane.wide ? words.boardNarrower : words.boardWider}</button>
              <button type="button" className="stem-workspace-remove" aria-label={words.closePane}
                onClick={() => {
                  const next = new Set(selection);
                  next.delete(pane.id);
                  setSelectedIds(next);
                  closePane(pane.id);
                }}>×</button>
              </div>
            </header>
            {renderPane(pane)}
          </section>;
        })}
      </div>
    </div>
  </aside>;
}
