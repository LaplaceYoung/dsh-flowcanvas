import { useMemo, useState } from 'react';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { parseSurfaces, resolveValue, surfaceFence, surfaceQuote } from './surface.mjs';

function Surface({ surface, inputActions, words }) {
  const [data, setData] = useState(surface.model);
  const [notice, setNotice] = useState('');
  const displayText = node => String(resolveValue(node.text, data) ?? '');
  function render(id) {
    const node = surface.nodes.get(id);
    switch (node.component) {
      case 'Text':
        return <p key={id} className={node.variant === 'caption' ? 'stem-canvas-note' : undefined}>{displayText(node)}</p>;
      case 'Row':
      case 'Column':
        return <div key={id} className={node.component === 'Row' ? 'stem-surface-row' : 'stem-surface-column'}>
          {node.children.map(render)}
        </div>;
      case 'Card':
        return <div key={id} className="stem-surface-card">{render(node.child)}</div>;
      case 'Slider': {
        const field = node.value['@path'].slice(1);
        const value = data.get(field);
        return <label key={id} className="stem-surface-slider">
          <span>{node.label}</span>
          <input type="range" min={node.min} max={node.max} step={node.steps ? (node.max - node.min) / node.steps : 'any'}
            value={value} onChange={event => {
              const next = event.currentTarget.valueAsNumber;
              setData(current => new Map(current).set(field, next));
              setNotice('');
            }} />
          <span aria-hidden="true">{value}</span>
        </label>;
      }
      case 'Button': {
        const label = displayText(surface.nodes.get(node.child));
        return <div className="stem-canvas-actions stem-surface-action" key={id}>
          <button type="button" className={'stem-surface-button-' + (node.variant ?? 'default')} disabled={!inputActions || !label} onClick={() => {
            const quote = surfaceQuote(surface, node, data, label);
            setNotice(quote ? inputActions.insertQuote(quote.text, quote.summary) ? words.drafted : words.tryAgain : words.surfaceMissingValue);
          }}>{label || words.surfaceAction}</button>
        </div>;
      }
    }
  }
  return <>
    {render('root')}
    <p className="stem-canvas-note" role="status">{notice}</p>
  </>;
}

export function SurfaceFence({ code, inputActions, words, labels }) {
  const outcome = useMemo(() => {
    try {
      return { surfaces: parseSurfaces(code) };
    } catch {
      return { invalid: true };
    }
  }, [code]);
  if (outcome.invalid) return <div className="stem-canvas-error">
    <p role="status">{words.surfaceError}</p>
    <FenceCodeBlock lang={surfaceFence} code={code} labels={labels.code} />
  </div>;
  return <div className="stem-surface">
    {outcome.surfaces.map(surface => <Surface key={surface.id} {...{ surface, inputActions, words }} />)}
  </div>;
}
