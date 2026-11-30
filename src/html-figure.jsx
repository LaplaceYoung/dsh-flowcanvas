import { useMemo, useState } from 'react';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { DisclosureSummary } from './disclosure.jsx';
import { FigureImage } from './figure-image.jsx';
import { renderHtmlFigure } from './html-figure.mjs';

export function HtmlFigure({ code, meta, labels, words }) {
  const svg = useMemo(() => renderHtmlFigure(code, meta), [code, meta]);
  const [failed, setFailed] = useState(false);
  const alt = code.match(/^\s*<!--\s*alt:\s*(.*?)\s*-->/i)?.[1].slice(0, 180) || words.htmlFigure;
  const url = svg && !failed ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) : null;
  return <figure className="stem-figure stem-code-figure">
    {url ? <>
      <FigureImage src={url} alt={alt} words={words} onError={() => setFailed(true)} />
      <div className="stem-canvas-actions"><a href={url} download="figure.svg">{words.tikzDownload}</a></div>
    </> : <p role="status">{words.htmlFigureError}</p>}
    <details className="stem-source" open={url ? undefined : true}>
      <DisclosureSummary>{words.htmlFigureSource}</DisclosureSummary>
      <FenceCodeBlock lang="html" code={code} labels={labels.code} diff={false} />
    </details>
  </figure>;
}
