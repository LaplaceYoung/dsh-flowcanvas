import { useCallback, useState } from 'react';
import { ImageLightbox } from '@deepseek-ai/dsh-client-ui-primitives';

export function FigureImage({ src, alt, words, onLoad, onError }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return <>
    <button type="button" className="stem-figure-image" aria-label={words.openFigure + ' · ' + alt}
      onClick={() => setOpen(true)}>
      <img src={src} alt={alt} decoding="async" onLoad={onLoad} onError={onError} />
    </button>
    {open && <ImageLightbox src={src} alt={alt} labels={{ dialog: words.openFigure, close: words.closeFigure }}
      onClose={close} />}
  </>;
}
