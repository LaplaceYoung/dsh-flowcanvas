import { useRef, useState } from 'react';
import { home } from './workspace.mjs';

export function Workspace({ panes, camera, words, updateCamera, movePane, closePane, renderPane, hide }) {
  const area = useRef(null);
  const drag = useRef(null);
  const [offset, setOffset] = useState(null);
  const [selected, setSelected] = useState('');
  const focused = panes.find(pane => pane.id === selected) ?? panes.at(-1);
  const shownCamera = offset?.id === 'camera' ? {
    ...camera, x: camera.x + offset.x, y: camera.y + offset.y,
  } : camera;
  function start(event, id) {
    if (event.button !== 0 || !event.isPrimary) return;
    if (id !== 'camera') setSelected(id);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id, x: event.clientX, y: event.clientY };
  }
  function delta(event) {
    const active = drag.current;
    if (!active) return null;
    return { id: active.id, x: event.clientX - active.x, y: event.clientY - active.y };
  }
  function end(event) {
    const final = delta(event);
    drag.current = null;
    setOffset(null);
    if (!final || (!final.x && !final.y)) return;
    if (final.id === 'camera') updateCamera({ ...camera, x: camera.x + final.x, y: camera.y + final.y });
    else movePane(final.id, final.x / camera.zoom, final.y / camera.zoom);
  }
  const dragActions = {
    onPointerMove: event => { if (drag.current) setOffset(delta(event)); },
    onPointerUp: end,
    onLostPointerCapture: () => { drag.current = null; setOffset(null); },
  };
  function zoom(multiplier) {
    const next = Math.min(1.5, Math.max(.4, camera.zoom * multiplier));
    const { clientWidth, clientHeight } = area.current;
    const cx = clientWidth / 2, cy = clientHeight / 2;
    const scale = next / camera.zoom;
    updateCamera({ zoom: next, x: cx - (cx - camera.x) * scale, y: cy - (cy - camera.y) * scale });
  }
  function locate(pane) {
    setSelected(pane.id);
    updateCamera({ ...camera, x: 12 - pane.x * camera.zoom, y: 12 - pane.y * camera.zoom });
  }
  function fit() {
    const minX = Math.min(...panes.map(pane => pane.x));
    const minY = Math.min(...panes.map(pane => pane.y));
    const width = Math.max(...panes.map(pane => pane.x)) - minX + 420;
    const height = Math.max(...panes.map(pane => pane.y)) - minY + 430;
    const viewport = area.current;
    const zoom = Math.min(1, Math.max(.4, Math.min((viewport.clientWidth - 24) / width, (viewport.clientHeight - 24) / height)));
    updateCamera({ zoom, x: 12 - minX * zoom, y: 12 - minY * zoom });
  }
  function pressHandle(event, pane) {
    const directions = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    setSelected(pane.id);
    movePane(pane.id, ...direction);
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
        {panes.length > 1 && <button type="button" onClick={fit}>{words.fitPanes}</button>}
        <button type="button" onClick={hide}>{words.hideWorkspace}</button>
      </div>
    </div>
    <div className="stem-workspace-viewport" ref={area}>
      <div className="stem-workspace-pan" onPointerDown={event => start(event, 'camera')} {...dragActions} />
      {!panes.length && <p className="stem-workspace-empty">{words.emptyWorkspace}</p>}
      <div className="stem-workspace-world" style={{ transform: 'translate(' + shownCamera.x + 'px,' +
        shownCamera.y + 'px) scale(' + shownCamera.zoom + ')' }}>
        {panes.map(pane => {
          const x = pane.x + (offset?.id === pane.id ? offset.x / camera.zoom : 0);
          const y = pane.y + (offset?.id === pane.id ? offset.y / camera.zoom : 0);
          return <section key={pane.id} aria-label={pane.label} className="stem-workspace-pane"
            style={{ transform: 'translate(' + x + 'px,' + y + 'px)', zIndex: focused?.id === pane.id ? 1 : undefined }}>
            <header className="stem-workspace-pane-head">
              <button className="stem-workspace-handle" type="button" title={words.movePane}
                onClick={() => setSelected(pane.id)} onKeyDown={event => pressHandle(event, pane)}
                onPointerDown={event => start(event, pane.id)} {...dragActions}>{pane.label}</button>
              <button type="button" className="stem-workspace-remove" aria-label={words.closePane}
                onClick={() => closePane(pane.id)}>×</button>
            </header>
            {renderPane(pane)}
          </section>;
        })}
      </div>
    </div>
  </aside>;
}
