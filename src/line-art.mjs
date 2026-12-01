import { fromMarkdown } from 'mdast-util-from-markdown';

export const lineArtFence = 'stem-lineart';

export function lineArtPresentation(meta) {
  const [, mode, pixels] = /^(?:(contrast|original)(?:\s+|$))?(?:(\d{2,3})px)?$/.exec(meta?.trim() ?? '') ?? [];
  const width = Number(pixels);
  return { mode, width: width >= 32 && width <= 640 ? width + 'px' : undefined };
}

export function isLineArtImage(code) {
  if (code.length > 4096) return false;
  const { children } = fromMarkdown(code);
  if (children.length !== 1 || children[0].type !== 'paragraph') return false;
  const [image] = children[0].children;
  return children[0].children.length === 1 && image.type === 'image'
    && Boolean(image.url.trim() && image.alt.trim());
}
