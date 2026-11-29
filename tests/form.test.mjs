import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { formQuote, parseForm } from '../src/form.mjs';
import { parseSheet } from '../src/sheet.mjs';

const example = await readFile(new URL('../examples/design-brief.md', import.meta.url), 'utf8');
const formSource = example.split('```')[1].slice('stem-form'.length);

test('an action quotes only its selected fields with stable keys, values, labels and units', () => {
  const spec = parseForm(formSource);
  const overrides = { width: '360', density: 'compact', 'show-progress': false, page: 'My courses' };
  const quote = formQuote(spec, spec.actions[0], overrides, 'Form');
  overrides.width = '800';
  assert.deepEqual(JSON.parse(quote.text), {
    form: 'course-card-brief', title: spec.title, action: 'compare-density', label: 'Compare density', fields: [
      { id: 'width', label: 'Preview width', value: 360, unit: 'px' },
      { id: 'density', label: 'Content density', value: 'compact', option: 'Compact' },
    ],
  });
  assert.equal(quote.summary.body, 'Preview width: 360 px\nContent density: Compact');
  assert.equal(formQuote(spec, spec.actions[0], { width: '200' }, 'Form'), null);
  assert.equal(formQuote(spec, spec.actions[0], { width: '' }, 'Form'), null);
  assert.equal(formQuote(spec, spec.actions[1], { page: '  ' }, 'Form'), null);
  const full = formQuote(spec, spec.actions[1], overrides, 'Form');
  assert.equal(JSON.parse(full.text).fields.find(field => field.id === 'show-progress').value, false);
});

test('form sheets share validation and reject ambiguous keys, unknown fields and executable properties', () => {
  const spec = parseForm(formSource);
  assert.equal(parseSheet(JSON.stringify({ blocks: [{ type: 'form', ...spec }] })).blocks[0].id, spec.id);
  const invalid = [
    { fields: [...spec.fields, spec.fields[0]] },
    { fields: [{ ...spec.fields[0], initial: 20 }] },
    { fields: [{ ...spec.fields[1], initial: 'missing' }] },
    { actions: [{ ...spec.actions[0], fields: ['missing'] }] },
    { actions: [{ ...spec.actions[0], fields: ['width', 'width'] }] },
    { actions: [spec.actions[0], spec.actions[0]] },
    { actions: [{ ...spec.actions[0], url: 'https://example.com' }] },
  ];
  for (const change of invalid) assert.throws(() => parseForm(JSON.stringify({ ...spec, ...change })));
});
