import { useId } from 'react';
import { FenceCodeBlock, MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives';
import { DisclosureSummary } from './disclosure.jsx';
import { isLineArtImage, lineArtPresentation } from './line-art.mjs';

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
  const { mode, width } = lineArtPresentation(meta);
  const classes = ['stem-lineart'];
  if (width) classes.push('stem-lineart-sized');
  const style = {
    '--stem-image-width': width,
    '--stem-ink-filter': mode === 'original' ? undefined : 'url("#' + filter + '")',
  };
  return <div className={classes.join(' ')} style={style}>
    {mode !== 'original' && <svg width="0" height="0" aria-hidden="true" focusable="false" className="stem-lineart-filter">
      <filter id={filter} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        {mode === 'contrast' ? <>
          {/* Lift nearly pure blue separately so blue labels still read as blue. */}
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 -4 1 0 0"
            result="blueInk" />
          <feFlood style={{ floodColor: 'light-dark(transparent, #82aaff)' }} />
          <feComposite in2="blueInk" operator="in" />
          <feComposite in2="SourceGraphic" operator="atop" result="blueAdjusted" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.6 -1.6 -1.6 0 1.25"
            result="darkInk" />
          <feFlood style={{ floodColor: 'light-dark(transparent, currentColor)' }} />
          <feComposite in2="darkInk" operator="in" />
          <feComposite in2="blueAdjusted" operator="atop" />
        </> : <>
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.2126 -.7152 -.0722 0 1" />
          <feComposite in2="SourceAlpha" operator="in" result="inkOpacity" />
          <feFlood floodColor="currentColor" />
          <feComposite in2="inkOpacity" operator="in" />
        </>}
      </filter>
    </svg>}
    <MarkdownText text={code} labels={labels} omitHtml />
  </div>;
}
