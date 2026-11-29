const grid = 48;
const paths = {
  resistor: 'M-19 0h4l3-7 6 14 6-14 6 14 6-14 3 7h4',
  capacitor: 'M-19 0h14m0-11v22m10-22v22m0-11h14',
  inductor: 'M-19 0h3a4 7 0 0 1 8 0 4 7 0 0 1 8 0 4 7 0 0 1 8 0 4 7 0 0 1 8 0h3',
  diode: 'M-19 0h10m0-8 16 8-16 8zm16-8v16m0-8h12',
  voltage: 'M-19 0h7m24 0h7m-7 0a12 12 0 1 0-24 0 12 12 0 1 0 24 0M-7 0h5m4 0h6m-3-3v6',
  current: 'M-19 0h7m24 0h7m-7 0a12 12 0 1 0-24 0 12 12 0 1 0 24 0M-6 0h12m-4-4 4 4-4 4',
  switch: 'M-19 0h7M12 0h7M-10-2 9-10M-8 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0m20 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
};
const mosfet = 'M-19 0h7v-7h9m6 0h9v7h7M-3-10v6m6-6v6M-9-13H9M0-13v-8M-10-7h-2';
const transistorArrow = { nmos: 'M1-7l-4-2v4z', pmos: 'M-1-7l4-2v4z' };
const pixels = ([x, y]) => [x * grid, y * grid];

function Symbol({ part }) {
  const [x, y] = pixels(part.from);
  if (part.type === 'ground') {
    return <g transform={`translate(${x} ${y})`}><path d="M0 0v7m-11 0h22m-7 5h-8m3 5h2" /></g>;
  }
  const [endX, endY] = pixels(part.to);
  const length = Math.hypot(endX - x, endY - y);
  const angle = Math.atan2(endY - y, endX - x) * 180 / Math.PI;
  const midpointX = (x + endX) / 2;
  const midpointY = (y + endY) / 2;
  const vertical = x === endX;
  const text = [part.label, part.value].filter(Boolean).join(' · ');
  const gate = part.type === 'nmos' || part.type === 'pmos';
  return <g>
    <g transform={`translate(${midpointX} ${midpointY}) rotate(${angle})`}>
      <path d={`M${-length / 2} 0H-19m38 0H${length / 2}`} />
      <path d={gate ? mosfet : paths[part.type]} />
      {gate && <path fill="currentColor" d={transistorArrow[part.type]} />}
    </g>
    {text && <text fill="currentColor" stroke="none" x={midpointX + (vertical ? 16 : 0)}
      y={midpointY + (vertical ? 5 : -15)} textAnchor={vertical ? 'start' : 'middle'}>{text}</text>}
  </g>;
}

export function Circuit({ spec, title }) {
  const points = [
    ...spec.parts.flatMap(({ from, to }) => to ? [from, to] : [from]),
    ...spec.wires.flat(), ...spec.junctions, ...spec.nodes.map(({ at }) => at),
  ];
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const minX = Math.min(...xs) * grid - 54;
  const minY = Math.min(...ys) * grid - 43;
  const longestLabel = Math.max(0, ...spec.parts.map(part => [part.label, part.value].filter(Boolean).join(' · ').length));
  const right = Math.max(...xs) * grid + Math.max(72, longestLabel * 7 + 25);
  const width = Math.max(250, right - minX);
  const height = Math.max(96, Math.max(...ys) * grid - minY + 30);
  return <div className="stem-scroll">
    <svg className="stem-svg" style={{ maxWidth: width, minWidth: Math.min(width, 400) }}
      viewBox={`${minX} ${minY} ${width} ${height}`} role="img" aria-label={title}>
      <g stroke="currentColor" fill="none" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"
        fontSize="13" fontFamily="ui-monospace, monospace">
        {spec.wires.map((wire, index) => <polyline key={index} points={wire.map(point => pixels(point).join(',')).join(' ')} />)}
        {spec.parts.map((part, index) => <Symbol key={index} part={part} />)}
        {spec.junctions.map(([x, y], index) => <circle key={index} fill="currentColor" cx={x * grid} cy={y * grid} r="3" />)}
        {spec.nodes.map(({ at: [x, y], name }, index) =>
          <text key={index} fill="currentColor" stroke="none" x={x * grid + 4} y={y * grid - 8}>{name}</text>)}
      </g>
    </svg>
  </div>;
}

export function converterCircuit(type) {
  const buck = type === 'buck';
  const left = buck ? 'Q1' : 'L1';
  const right = buck ? 'L1' : 'D1';
  return {
    parts: [
      { type: 'voltage', from: [1, 4], to: [1, 2], label: 'Vin' },
      { type: buck ? 'switch' : 'inductor', from: [1, 2], to: [4, 2], label: left },
      { type: buck ? 'inductor' : 'diode', from: [4, 2], to: [7, 2], label: right },
      { type: buck ? 'diode' : 'switch', from: [4, 4], to: [4, 2], label: buck ? 'D1' : 'Q1' },
      { type: 'capacitor', from: [7, 2], to: [7, 4], label: 'Cout' },
      { type: 'resistor', from: [9, 2], to: [9, 4], label: 'Rload' },
      { type: 'ground', from: [4, 4] },
    ],
    wires: [[[1, 4], [4, 4], [7, 4], [9, 4]], [[7, 2], [9, 2]]],
    junctions: [[4, 2], [4, 4], [7, 2], [7, 4]],
    nodes: [{ at: [4, 2], name: 'SW' }, { at: [7, 2], name: 'Vout' }],
  };
}
