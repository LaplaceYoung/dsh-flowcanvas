import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parentPort, workerData } from 'node:worker_threads';
import { JSDOM } from 'jsdom';
import tikzjax from 'node-tikzjax';
import opentype from 'opentype.js';

const require = createRequire(import.meta.url);
const fontsDirectory = join(dirname(require.resolve('node-tikzjax/package.json')), 'css/bakoma/ttf');
const namespace = 'http://www.w3.org/2000/svg';
const maxSvgBytes = 768_000;
const allowedElements = new Set([
  'g', 'path', 'text', 'defs', 'clipPath', 'rect', 'line', 'circle', 'ellipse',
  'polyline', 'polygon', 'linearGradient', 'radialGradient', 'stop',
]);
const geometry = new Set([
  'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'fx', 'fy', 'r', 'rx', 'ry', 'width', 'height',
  'd', 'points', 'transform', 'gradientTransform', 'opacity', 'stroke-width', 'stroke-opacity',
  'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit', 'fill-opacity', 'stop-opacity', 'offset',
]);
const keywords = {
  'clip-rule': /^(evenodd|nonzero)$/,
  'fill-rule': /^(evenodd|nonzero)$/,
  'stroke-linecap': /^(butt|round|square)$/,
  'stroke-linejoin': /^(miter|round|bevel)$/,
  gradientUnits: /^(userSpaceOnUse|objectBoundingBox)$/,
  spreadMethod: /^(pad|reflect|repeat)$/,
};
const id = /^[A-Za-z_][A-Za-z0-9_.:-]{0,127}$/;
const reference = /^url\(#[A-Za-z_][A-Za-z0-9_.:-]{0,127}\)$/;
const color = /^(?:#[\da-f]{3,8}|none|transparent|currentColor|[a-z]{3,20}|rgba?\([\d.,% ]+\))$/i;
const coordinate = /^[\d.,()+\- %a-zA-Z]*$/;

function luminance(channels) {
  const linear = channels.map(channel => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

const darkContrast = 4.5 * (luminance([25, 25, 27]) + 0.05) - 0.05;

function darkPaint(value) {
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value)?.[1];
  if (!hex) return;
  const components = hex.length === 3 ? Array.from(hex, digit => digit.repeat(2)) : hex.match(/../g);
  const original = components.map(pair => Number.parseInt(pair, 16));
  if (luminance(original) >= darkContrast) return;
  for (let step = 1; step <= 20; step++) {
    const lightened = original.map(channel => Math.round(channel + (255 - channel) * step / 20));
    if (luminance(lightened) >= darkContrast) {
      return '#' + lightened.map(channel => channel.toString(16).padStart(2, '0')).join('');
    }
  }
}

function copyAttributes(source, target, paint) {
  for (const { name, value, namespaceURI } of source.attributes) {
    if (namespaceURI) continue;
    if (name === 'id' && id.test(value)
      || geometry.has(name) && coordinate.test(value)
      || name === 'clip-path' && reference.test(value)
      || Object.hasOwn(keywords, name) && keywords[name].test(value)) {
      target.setAttribute(name, value);
    }
    if (name === 'fill' || name === 'stroke' || name === 'stop-color') {
      if (reference.test(value) || color.test(value)) {
        target.setAttribute(name, paint(value));
      }
    }
  }
}

async function toPortableSvg(source) {
  if (Buffer.byteLength(source) > maxSvgBytes) throw new Error('SVG is too large.');
  const dom = new JSDOM();
  try {
    const { document, DOMParser, XMLSerializer } = dom.window;
    const figures = new DOMParser().parseFromString(source, 'text/html').querySelectorAll('svg');
    if (figures.length !== 1) throw new Error('Expected exactly one SVG figure.');
    const [original] = figures;
    const viewBox = original.getAttribute('viewBox')?.trim().split(/\s+/).map(Number);
    if (original.namespaceURI !== namespace || original.localName !== 'svg'
      || viewBox?.length !== 4 || !viewBox.every(number => Number.isFinite(number) && Math.abs(number) <= 10_000)
      || viewBox[2] < 1 || viewBox[3] < 1) throw new Error('Expected one SVG figure with a valid drawing area.');
    const svg = document.createElementNS(namespace, 'svg');
    svg.setAttribute('viewBox', viewBox.join(' '));
    svg.setAttribute('width', String(Math.ceil(viewBox[2] * 4 / 3)));
    svg.setAttribute('height', String(Math.ceil(viewBox[3] * 4 / 3)));
    svg.setAttribute('fill', 'currentColor');
    const style = document.createElementNS(namespace, 'style');
    svg.append(style);

    const fonts = new Map();
    const darkColors = new Map();
    function paint(value) {
      if (/^(?:black|#000|#000000)$/i.test(value)) return 'currentColor';
      if (!darkColors.has(value)) {
        if (darkColors.size >= 256) throw new Error('The figure uses too many colors.');
        const dark = darkPaint(value);
        darkColors.set(value, dark && ['--tex-paint-' + darkColors.size, dark]);
      }
      const entry = darkColors.get(value);
      return entry ? 'var(' + entry[0] + ',' + value + ')' : value;
    }
    let nodes = 0;
    let glyphs = 0;
    let rendered = 0;
    async function append(node, target, depth) {
      if (node.namespaceURI !== namespace || !allowedElements.has(node.localName)) return;
      if (++nodes > 6000 || depth > 96) throw new Error('The figure is too complex.');
      const text = node.localName === 'text';
      const output = document.createElementNS(namespace, text ? 'path' : node.localName);
      copyAttributes(node, output, paint);
      if (text) {
        const family = node.getAttribute('font-family');
        const size = Number(node.getAttribute('font-size'));
        const x = Number(node.getAttribute('x'));
        const y = Number(node.getAttribute('y'));
        const label = node.textContent;
        if (glyphs + label.length > 1600) throw new Error('The figure contains too many TeX glyphs.');
        if (!/^[a-z\d]{1,16}$/.test(family ?? '') || ![x, y, size].every(Number.isFinite) || size <= 0 || size > 500) {
          throw new Error('The figure uses an unsupported TeX font.');
        }
        if (!fonts.has(family)) {
          if (fonts.size >= 24) throw new Error('The figure uses too many fonts.');
          const file = await readFile(join(fontsDirectory, family + '.ttf')).catch(() => null);
          if (!file) throw new Error('Font ' + family + ' is missing from the TeX distribution.');
          fonts.set(family, opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)));
        }
        glyphs += label.length;
        const path = fonts.get(family).getPath(label, x, y, size, { kerning: false }).toPathData(3);
        output.setAttribute('d', path);
      } else {
        for (const child of node.children) await append(child, output, depth + 1);
      }
      if (node.localName !== 'defs') rendered += /^(path|text|rect|line|circle|ellipse|polyline|polygon)$/.test(node.localName) ? 1 : 0;
      target.append(output);
    }
    for (const child of original.children) await append(child, svg, 0);
    if (!rendered) throw new Error('No vector drawing was produced.');
    const dark = [...darkColors.values()].filter(Boolean).map(entry => entry.join(':')).join(';');
    style.textContent = 'svg{color:#202124}@media(prefers-color-scheme:dark){svg{color:#eeeef0;' + dark + '}}';
    const result = new XMLSerializer().serializeToString(svg);
    if (Buffer.byteLength(result) > maxSvgBytes) throw new Error('SVG is too large.');
    return result;
  } finally {
    dom.window.close();
  }
}

async function compile(source) {
  const logs = [];
  console.log = (...args) => {
    if (logs.length < 128) logs.push(args.join(' ').slice(0, 256));
  };
  await tikzjax.load();
  const dvi = await tikzjax.tex(source, { showConsole: true }).catch(() => null);
  const error = logs.slice(2).join('\n').match(/^! (?!Emergency stop\.)(.{1,240})/m)?.[1];
  if (error) throw new Error(error);
  if (!dvi) throw new Error('TeX could not produce a figure.');
  if (dvi.length > 128_000) throw new Error('TeX output is too large.');
  const svg = await tikzjax.dvi2svg(dvi, { disableSanitize: true, disableOptimize: true });
  return toPortableSvg(svg);
}

try {
  parentPort.postMessage({ svg: await compile(workerData.source) });
} catch (error) {
  parentPort.postMessage({ error: String(error?.message ?? error).slice(0, 256) });
}
