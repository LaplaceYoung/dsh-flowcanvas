import createDOMPurify from 'dompurify';

export const htmlFigureFence = 'html-figure';
const xhtml = 'http://www.w3.org/1999/xhtml';
const svg = 'http://www.w3.org/2000/svg';
const tags = [
  'section', 'div', 'span', 'p', 'strong', 'em', 'small', 'sup', 'sub', 'code', 'br',
  'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption',
  'svg', 'g', 'path', 'line', 'polyline', 'polygon', 'circle', 'ellipse', 'rect', 'text', 'tspan',
];
const attributes = [
  'style', 'colspan', 'rowspan', 'dir', 'lang', 'width', 'height', 'viewBox', 'x', 'y', 'dx', 'dy',
  'd', 'points', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'transform', 'opacity',
  'text-anchor', 'dominant-baseline', 'fill', 'fill-opacity', 'stroke', 'stroke-width',
  'stroke-dasharray', 'stroke-linejoin', 'stroke-linecap', 'stroke-opacity',
];
const paint = /^(?:currentcolor|none|transparent|[a-z]{3,20}|#[\da-f]{3,8}|rgba?\([\d.,% /]+\)|hsla?\([\d.,% /]+\))$/i;
const cssProperties = new Set([
  'display', 'box-sizing', 'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height',
  'padding', 'padding-inline', 'padding-block', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-inline', 'margin-block', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'gap', 'row-gap', 'column-gap', 'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row',
  'flex', 'flex-wrap', 'flex-direction', 'flex-grow', 'flex-shrink', 'flex-basis',
  'align-items', 'align-self', 'justify-items', 'justify-content', 'justify-self',
  'position', 'left', 'right', 'top', 'bottom', 'inset', 'transform', 'transform-origin',
  'color', 'background-color', 'border', 'border-radius', 'border-top', 'border-right',
  'border-bottom', 'border-left', 'border-width', 'border-style', 'border-color', 'border-collapse',
  'font', 'font-size', 'font-family', 'font-weight', 'font-style', 'line-height', 'letter-spacing',
  'text-align', 'text-decoration', 'white-space', 'overflow-wrap', 'vertical-align', 'opacity',
]);
const cssFunctions = new Set([
  'rgb', 'rgba', 'hsl', 'hsla', 'calc', 'min', 'max', 'clamp', 'minmax', 'repeat',
  'translate', 'translatex', 'translatey', 'scale', 'scalex', 'scaley', 'rotate',
]);

function cleanStyle(element) {
  const { style } = element;
  if (!style) return;
  for (const name of Array.from(style)) {
    const value = style.getPropertyValue(name);
    const functions = Array.from(value.matchAll(/([\w-]+)\s*\(/g), ([, fn]) => fn.toLowerCase());
    if (!cssProperties.has(name) || !/^[\p{L}\p{N}\s.,#%()+*/:'"\-]+$/u.test(value)
      || functions.some(fn => !cssFunctions.has(fn))) style.removeProperty(name);
  }
}

export function renderHtmlFigure(code, meta, view = window) {
  const size = /^(\d{2,4})x(\d{2,4})$/.exec(meta?.trim() ?? '');
  if (!size || new TextEncoder().encode(code).byteLength > 12 * 1024) return null;
  const [, width, height] = size.map(Number);
  if (width < 32 || height < 24 || width > 1200 || height > 900) return null;

  const fragment = createDOMPurify(view).sanitize(code, {
    ALLOWED_TAGS: tags, ALLOWED_ATTR: attributes, ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false,
    RETURN_DOM_FRAGMENT: true,
  });
  const elements = fragment.querySelectorAll('*');
  if (elements.length > 240 || (!fragment.textContent.trim() && !fragment.querySelector('svg'))) return null;
  for (const element of elements) {
    cleanStyle(element);
    for (const name of ['fill', 'stroke']) {
      if (element.hasAttribute(name) && !paint.test(element.getAttribute(name))) element.removeAttribute(name);
    }
  }
  const body = view.document.createElementNS(xhtml, 'div');
  body.setAttribute('style', 'font:16px/1.4 system-ui,sans-serif;color:inherit;display:flow-root');
  body.append(fragment);
  const markup = new view.XMLSerializer().serializeToString(body);
  return '<svg xmlns="' + svg + '" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">' +
    '<style>svg{color:#202124}@media(prefers-color-scheme:dark){svg{color:#eeeef0}}</style>' +
    '<foreignObject width="100%" height="100%">' + markup + '</foreignObject></svg>';
}
