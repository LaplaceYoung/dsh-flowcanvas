import DOMPurify from 'dompurify';
import { useEffect, useId, useMemo, useRef } from 'react';

const tags = [
  'article', 'aside', 'section', 'header', 'footer', 'div', 'span', 'p', 'h1', 'h2', 'h3', 'h4',
  'strong', 'em', 'small', 'code', 'br', 'hr', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'caption', 'label', 'input', 'output', 'meter',
  'details', 'summary', 'button', 'style',
];
const attributes = [
  'class', 'id', 'for', 'type', 'min', 'max', 'step', 'value', 'name', 'checked', 'open', 'style',
  'data-bind', 'data-value', 'data-canvas-target', 'data-toggle', 'aria-label',
];

function bindControls(channel) {
  const outputs = [...document.querySelectorAll('[data-value]')];
  const controls = [...document.querySelectorAll('input[type=range][data-bind], input[type=checkbox][data-bind], details[data-bind], button[data-toggle]')]
    .filter(control => /^[a-z][a-z0-9-]{0,35}$/.test(control.dataset.bind ?? control.dataset.toggle));
  const targets = [...document.querySelectorAll('[data-canvas-target]')];
  let selecting = false;
  let targetIds = [];
  const send = (type, payload = {}) => parent.postMessage({ channel, type, ...payload }, '*');
  const read = control => {
    if (control.tagName === 'BUTTON') return control.getAttribute('aria-pressed') === 'true';
    if (control.tagName === 'DETAILS') return control.open;
    return control.type === 'checkbox' ? control.checked : control.valueAsNumber;
  };
  function reflect(control) {
    const name = control.dataset.bind ?? control.dataset.toggle;
    const value = read(control);
    if (typeof value === 'boolean' || Number.isFinite(value)) {
      document.documentElement.style.setProperty('--' + name, String(value));
      for (const output of outputs.filter(output => output.dataset.value === name)) {
        if (output.tagName === 'METER') output.value = Number(value);
        else output.textContent = String(value);
      }
    }
  }
  for (const control of controls) {
    const name = control.dataset.bind ?? control.dataset.toggle;
    const button = control.tagName === 'BUTTON';
    const details = control.tagName === 'DETAILS';
    if (button) control.setAttribute('aria-pressed', 'false');
    reflect(control);
    control.addEventListener(button ? 'click' : details ? 'toggle' : 'input', () => {
      if (button) control.setAttribute('aria-pressed', String(!read(control)));
      reflect(control);
      if (channel) send('value', { name, value: read(control) });
    });
  }
  if (!channel) return;
  addEventListener('message', event => {
    if (event.source !== parent || event.data?.channel !== channel || event.data.type !== 'sync') return;
    selecting = event.data.selecting;
    targetIds = event.data.targets;
    for (const target of targets) {
      const active = selecting && targetIds.includes(target.dataset.canvasTarget);
      target.toggleAttribute('data-canvas-selectable', active);
      if (active && !target.matches('button,input,summary')) target.tabIndex = 0;
      if (!active) target.removeAttribute('tabindex');
    }
    for (const control of controls) {
      const key = control.dataset.bind ?? control.dataset.toggle;
      if (!Object.hasOwn(event.data.values, key)) continue;
      const value = event.data.values[key];
      if (read(control) === value) continue;
      if (control.tagName === 'BUTTON') control.setAttribute('aria-pressed', String(value));
      else if (control.tagName === 'DETAILS') control.open = Boolean(value);
      else if (control.type === 'checkbox') control.checked = Boolean(value);
      else if (typeof value === 'number') control.valueAsNumber = value;
      reflect(control);
    }
  });
  function select(event) {
    if (!selecting) return;
    const target = event.target.closest?.('[data-canvas-selectable]');
    if (!target) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    send('target', { target: target.dataset.canvasTarget,
      state: controls.filter(control => target.contains(control)).slice(0, 8)
        .map(control => [control.dataset.bind ?? control.dataset.toggle, read(control)]) });
  }
  document.addEventListener('click', select, true);
  document.addEventListener('keydown', event => {
    if (!selecting) return;
    if (event.key === 'Escape') send('cancel');
    if (event.key === 'Enter' || event.key === ' ') select(event);
  }, true);
}

function widgetDocument(body, channel, changes) {
  const clean = DOMPurify.sanitize(body, {
    ALLOWED_TAGS: tags,
    ALLOWED_ATTR: attributes,
    ALLOW_DATA_ATTR: false,
    FORCE_BODY: true,
  });
  const overrides = changes.map(({ target, maxWidthPx, paddingBlockPx }) =>
    '@media(max-width:' + maxWidthPx + 'px){[data-canvas-target="' + target + '"]{padding-block:' + paddingBlockPx + 'px!important}}').join('');
  return '<!doctype html><html><head><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'nonce-stem-widget\'; style-src \'unsafe-inline\'; form-action \'none\'; base-uri \'none\'">' +
    '<style>:root{color-scheme:light dark;color:light-dark(#25252a,#e8e8ec);font:15px/1.55 system-ui}body{margin:0;padding:2px}button,input,summary{cursor:pointer}input{max-width:100%}*{box-sizing:border-box}p{margin:.5em 0}</style>' +
    '</head><body>' + clean + '<style>' + overrides +
    '[data-canvas-selectable]{cursor:crosshair!important}[data-canvas-selectable]:is(:hover,:focus-visible){outline:2px solid Highlight!important;outline-offset:2px}</style>' +
    '<script nonce="stem-widget">(' + bindControls.toString() + ')(' + JSON.stringify(channel) + ')</script></body></html>';
}

const noChanges = [];
const noTargets = {};
const noValues = {};
const validName = /^[a-z][a-z0-9-]{0,35}$/;
const validValue = value => typeof value === 'boolean' || Number.isFinite(value);

export function Widget({ title, body, height, changes = noChanges, targets = noTargets,
  values = noValues, selecting = false, width, onValue, onSelect, onCancel }) {
  const ref = useRef(null);
  const id = useId();
  const channel = onValue || onSelect ? id : null;
  const srcDoc = useMemo(() => widgetDocument(body, channel, changes), [body, channel, changes]);
  const sync = () => {
    if (!channel) return;
    ref.current?.contentWindow?.postMessage({ channel, type: 'sync', values, selecting, targets: Object.keys(targets) }, '*');
  };
  useEffect(sync, [channel, values, selecting, targets]);
  useEffect(() => {
    if (!channel) return undefined;
    function receive(event) {
      const data = event.data;
      if (event.source !== ref.current?.contentWindow || event.origin !== 'null' || data?.channel !== channel) return;
      if (data.type === 'value' && typeof data.name === 'string' && validName.test(data.name) && validValue(data.value)) {
        onValue?.(data.name, data.value);
      } else if (selecting && data.type === 'target' && typeof data.target === 'string' && Object.hasOwn(targets, data.target)) {
        const context = Array.isArray(data.state) ? Object.fromEntries(data.state.slice(0, 8)
          .filter(entry => Array.isArray(entry) && typeof entry[0] === 'string' && validName.test(entry[0]) && validValue(entry[1]))) : {};
        onSelect?.(data.target, targets[data.target], context);
      } else if (selecting && data.type === 'cancel') onCancel?.();
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [channel, targets, selecting, onValue, onSelect, onCancel]);
  return <div className="stem-scroll"><iframe ref={ref} className="stem-canvas-widget" sandbox="allow-scripts"
    title={title} height={height} style={width ? { width } : undefined} srcDoc={srcDoc} onLoad={sync} /></div>;
}
