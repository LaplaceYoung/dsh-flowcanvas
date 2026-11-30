import { useEffect, useRef, useState } from 'react';
import { DisclosureSummary } from './disclosure.jsx';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { latexFigureFence, latexFigureSource, tikzPath } from './tikz-protocol.mjs';
import { FigureImage } from './figure-image.jsx';

export function TikzFigure({ code, language = 'tikz', description, words, labels, inputActions, onReference, onReady }) {
  const frame = useRef(null);
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [render, setRender] = useState(null);
  const [notice, setNotice] = useState('');
  const alt = description || code.match(/^%\s*alt:\s*(.+)/im)?.[1].trim().slice(0, 180) || words.tikzFigure;
  useEffect(() => {
    if (!globalThis.IntersectionObserver) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: '160px' });
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    let url;
    async function compile() {
      try {
        const response = await fetch(tikzPath.slice(1), {
          method: 'POST', signal: controller.signal,
          headers: { 'content-type': 'text/plain; charset=utf-8' },
          body: language === latexFigureFence ? latexFigureSource(code) : code,
        });
        const result = await response.json();
        if (!response.ok || typeof result.svg !== 'string') {
          setRender({ error: typeof result.error === 'string' ? result.error : '' });
          return;
        }
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(new Blob([result.svg], { type: 'image/svg+xml' }));
        setRender({ url });
      } catch (error) {
        if (!controller.signal.aborted) setRender({ error: '' });
      }
    }
    void compile();
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [code, language, visible, attempt]);
  function referenceFigure() {
    const excerpt = '\x60\x60\x60' + language + '\n' + code + '\n\x60\x60\x60';
    const inserted = inputActions.insertQuote(excerpt, {
      label: words.tikzFigure, title: alt, body: excerpt,
    });
    setNotice(inserted ? words.drafted : words.tryAgain);
  }
  return <figure ref={frame} className="stem-figure stem-tikz stem-code-figure">
    {render?.url && <FigureImage src={render.url} alt={alt} words={words} onLoad={onReady}
      onError={() => setRender({ error: '' })} />}
    {!render && <p className="stem-canvas-note" role="status">{words.tikzCompiling}</p>}
    {render && !render.url && <>
      <p role="status">{words.tikzError}{render.error ? ' · ' + render.error : ''}</p>
      <div className="stem-canvas-actions">
        <button type="button" onClick={() => { setRender(null); setAttempt(current => current + 1); }}>{words.tikzRetry}</button>
      </div>
    </>}
    <div className="stem-canvas-actions">
      {render?.url && <a href={render.url} download="figure.svg">{words.tikzDownload}</a>}
      {render?.url && (inputActions || onReference) && <button type="button" onClick={onReference ?? referenceFigure}>{words.ask}</button>}
    </div>
    {notice && <p className="stem-canvas-note" role="status">{notice}</p>}
    <details className="stem-source" open={render && !render.url ? true : undefined}>
      <DisclosureSummary>{words.tikzSource}</DisclosureSummary>
      <FenceCodeBlock lang="latex" code={code} labels={labels.code} diff={false} />
    </details>
  </figure>;
}
