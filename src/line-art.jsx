import { useId } from 'react';
import { FenceCodeBlock, MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives';
import { DisclosureSummary } from './disclosure.jsx';
import { isLineArtImage } from './line-art.mjs';

export function LineArt({ code, meta, streaming, labels, words }) {
  const filter = useId();
  if (streaming) return <p role="status">{words.lineArtPending}</p>;
  if (!isLineArtImage(code)) return <>
    <p role="status">{words.lineArtError}</p>
    <details className="stem-canvas-disclosure">
      <DisclosureSummary>{words.lineArtSource}</DisclosureSummary>
      <FenceCodeBlock lang="markdown" code={code} labels={labels.code} diff={false} />
    </details>
  </>;
  if (meta?.trim() === 'contrast') return <div className="stem-lineart stem-lineart-contrast">
    <MarkdownText text={code} labels={labels} omitHtml />
  </div>;
  return <div className="stem-lineart" style={{ '--stem-ink-filter': 'url("#' + filter + '")' }}>
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="stem-lineart-filter">
      <filter id={filter} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.2126 -.7152 -.0722 0 1" />
        <feComposite in2="SourceAlpha" operator="in" result="inkOpacity" />
        <feFlood floodColor="currentColor" />
        <feComposite in2="inkOpacity" operator="in" />
      </filter>
    </svg>
    <MarkdownText text={code} labels={labels} omitHtml />
  </div>;
}
