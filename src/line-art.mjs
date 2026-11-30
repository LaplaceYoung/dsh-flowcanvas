import { fromMarkdown } from 'mdast-util-from-markdown';

export const lineArtFence = 'stem-lineart';

export function isLineArtImage(code) {
  if (code.length > 4096) return false;
  const { children } = fromMarkdown(code);
  if (children.length !== 1 || children[0].type !== 'paragraph') return false;
  const [image] = children[0].children;
  return children[0].children.length === 1 && image.type === 'image'
    && Boolean(image.url.trim() && image.alt.trim());
}
