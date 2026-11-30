import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { layoutTopology, parseTopology, topologyConnections, topologyFence, topologyQuote } from './topology.mjs';

export function Topology({ spec, inputActions, words }) {
  const id = useId();
  const frame = useRef(null);
  const [available, setAvailable] = useState(0);
  const [selected, setSelected] = useState(spec.nodes[0].id);
  const [notice, setNotice] = useState('');
  const horizontal = useMemo(() => layoutTopology(spec, 'LR'), [spec]);
  const vertical = useMemo(() => layoutTopology(spec, 'TB'), [spec]);
  const layout = horizontal.width <= available ? horizontal : vertical;
  const node = spec.nodes.find(node => node.id === selected);
  const connections = topologyConnections(spec, selected);

  useEffect(() => {
    const element = frame.current;
    const observer = new ResizeObserver(([entry]) => setAvailable(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function reference() {
    const { text, summary } = topologyQuote(spec, node, words.topologyReference);
    setNotice(inputActions.insertQuote(text, summary) ? words.drafted : words.tryAgain);
  }

  return <figure className="stem-topology" aria-labelledby={id + '-title'}>
    <figcaption id={id + '-title'}>{spec.title}</figcaption>
    <div className="stem-topology-scroll" ref={frame} role="group" tabIndex={layout.width > available || layout.height > 600 ? 0 : undefined}
      aria-label={words.topologyDiagram}>
      <div className="stem-topology-graph" style={{ width: layout.width, height: layout.height }}>
        <svg viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true">
          <defs>
            <marker id={id + '-arrow'} markerWidth="7" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse">
              <path d="M0 0 7 4 0 8Z" fill="context-stroke" />
            </marker>
          </defs>
          {layout.edges.map((edge, index) => <polyline key={index}
            data-related={edge.from === selected || edge.to === selected}
            points={edge.points.map(({ x, y }) => `${x},${y}`).join(' ')}
            strokeDasharray={edge.dashed ? '5 4' : undefined}
            markerEnd={edge.directed ? `url(#${id}-arrow)` : undefined} />)}
        </svg>
        {layout.edges.map((edge, index) => edge.label && <span key={index} className="stem-topology-edge-label" aria-hidden="true"
          style={{ left: edge.x, top: edge.y, width: edge.width }}>{edge.label}</span>)}
        {layout.nodes.map(node => <button key={node.id} type="button" aria-pressed={selected === node.id}
          style={{ left: node.x - node.width / 2, top: node.y - node.height / 2, width: node.width, height: node.height }}
          onClick={() => { setSelected(node.id); setNotice(''); }}>{node.label}</button>)}
      </div>
    </div>
    <div className="stem-topology-readout" aria-live="polite">
      <p><strong>{node.label}</strong></p>
      {node.detail && <p>{node.detail}</p>}
      {connections.length ? <ul aria-label={words.topologyConnections}>{connections.map((edge, index) => <li key={index}>
        {edge.from.label}{' '}
        <span aria-hidden="true">{edge.directed ? '→' : '—'}</span>
        <span className="stem-topology-sr-only">{edge.directed ? words.topologyTo : words.topologyBetween}</span>
        {' '}{edge.to.label}{edge.label && ' · ' + edge.label}
      </li>)}</ul> : <p>{words.topologyNoConnections}</p>}
    </div>
    {inputActions && <div className="stem-canvas-actions">
      <button type="button" onClick={reference}>{words.topologyReference}</button>
      {notice && <span role="status" className="stem-canvas-note">{notice}</span>}
    </div>}
  </figure>;
}

export function TopologyFence({ code, words, labels, inputActions }) {
  const result = useMemo(() => {
    try { return { spec: parseTopology(code) }; }
    catch (error) { return { error: error.message }; }
  }, [code]);
  return result.spec ? <Topology key={code} spec={result.spec} {...{ words, inputActions }} /> : <>
    <p role="status">{words.topologyError} · {result.error}</p>
    <FenceCodeBlock lang={topologyFence} code={code} labels={labels.code} diff={false} />
  </>;
}
