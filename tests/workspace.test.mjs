import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPatch } from 'diff';
import { applyVersion, currentVersion, indexObjects, objectQuote, undoVersion } from '../src/objects.mjs';
import { exportHistory, formatRevisionDiff, groupVersions } from '../src/history.mjs';
import { arrangePanes, closePane, createGroup, findPanes, fitCamera, movePanes, openMaterial, openPane, readWorkspace, removeGroup, saveWorkspace, setObjectValue, zoomCamera } from '../src/workspace.mjs';

test('cursor zoom preserves the world point and overview includes large negative and positive coordinates', () => {
  assert.deepEqual(zoomCamera({ x: -5000, y: 9000, zoom: .2 }, .1, 180, 200), { x: -2410, y: 4600, zoom: .1 });
  const panes = [{ id: 'a', x: -15000, y: 0 }, { id: 'b', x: 15000, y: 50 }];
  const sizes = new Map(panes.map(pane => [pane.id, { width: 420, height: 100 }]));
  const camera = fitCamera(panes, sizes, { clientWidth: 524, clientHeight: 324 });
  assert.ok(camera.zoom < .02);
  assert.ok(Math.abs(panes[0].x * camera.zoom + camera.x - 12) < .001);
  assert.ok(Math.abs((panes[1].x + 420) * camera.zoom + camera.x - 512) < .001);
});

test('adding a resource after an expanded card leaves room and returns to a readable zoom', () => {
  const state = { nextId: 1, panes: [{ x: -10000, y: 500, wide: true }], camera: { x: 0, y: 0, zoom: .015 } };
  const next = openMaterial(state, { kind: 'website', url: 'https://example.test/' });
  assert.equal(next.panes[1].x, -9264);
  assert.deepEqual(next.camera, { x: 9276, y: -488, zoom: 1 });
});

test('card search matches case-insensitive names, paths and localized types across multiple terms', () => {
  const panes = [
    { id: 'site', label: 'example.test/review', kindLabel: 'Website' },
    { id: 'doc', label: 'design/review.md', kindLabel: '工作区文件' },
  ];
  assert.deepEqual(findPanes(panes, '  REVIEW  '), panes);
  assert.deepEqual(findPanes(panes, '工作区 design'), [panes[1]]);
  assert.deepEqual(findPanes(panes, 'ＷＥＢＳＩＴＥ review'), [panes[0]]);
  assert.deepEqual(findPanes(panes, 'Website design'), []);
});

test('fitting restores a readable zoom and centers measured cards including negative positions', () => {
  const viewport = { clientWidth: 524, clientHeight: 324 };
  const panes = [{ id: 'near', x: -225, y: -30 }, { id: 'far', x: 275, y: 10 }];
  const sizes = new Map([['near', { width: 200, height: 90 }], ['far', { width: 300, height: 160 }]]);
  assert.deepEqual(fitCamera([panes[0]], sizes, viewport), { zoom: 1, x: 387, y: 147 });
  assert.deepEqual(fitCamera(panes, sizes, viewport), { zoom: .625, x: 152.625, y: 118.25 });
  assert.equal(fitCamera(panes, new Map(), viewport), undefined);
});

const fixture = await readFile(new URL('../examples/workspace.md', import.meta.url), 'utf8');
const revisionFixture = await readFile(new URL('../examples/course-card-revision.md', import.meta.url), 'utf8');
const row = (seq, text, extra) => ({ role: 'assistant', seq, text, ...extra });
const fence = spec => '\n```canvas-object\n' + JSON.stringify(spec) + '\n```\n';
const revision = (key, base, target = 'primary-action') => fence({
  schema: 1, op: 'revise', key, object: '42/course-card', base, target,
  change: { maxWidthPx: 380, paddingBlockPx: 6 },
});
function testStorage() {
  const items = new Map();
  return () => ({ getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) });
}

test('addresses come from settled top-level fences and include their message sequence', () => {
  const { versions } = indexObjects([
    row(30, fixture, { streaming: true }),
    row(31, fixture, { role: 'user' }),
    row(32, '````markdown\n' + fixture + '\n````'),
    row(42, fixture),
    row(43, fixture.split('```').at(-2).replace(/^canvas-object/, '```canvas-object')),
    row(47, fixture),
  ]);
  assert.deepEqual([...versions.keys()], ['42/buck', '42/course-card', '47/buck', '47/course-card']);
});

test('duplicate keys and invalid revision targets cannot create ambiguous versions', () => {
  const { versions, errors } = indexObjects([
    row(31, fixture + '\n' + fixture),
    row(42, fixture),
    row(52, revision('unknown-target', '42/course-card', 'unlisted')),
    row(55, revision('missing-base', '6/course-card')),
  ]);
  assert.deepEqual([...versions.keys()], ['42/buck', '42/course-card']);
  assert.equal(errors.get('31/course-card'), 'duplicate');
  assert.equal(errors.get('52/unknown-target'), 'badTarget');
  assert.equal(errors.get('55/missing-base'), 'missingBase');
});

test('edits wait for an explicit apply, preserve the base and reject stale updates', () => {
  const rows = [row(42, fixture), row(52, revision('compact', '42/course-card')),
    row(54, revision('alternate', '42/course-card')), row(56, revision('chained', '52/compact'))];
  const { versions } = indexObjects(rows);
  const state = readWorkspace(testStorage(), 'one');
  const changed = applyVersion(versions, state, '52/compact');
  assert.equal(currentVersion(versions, changed, '42/course-card'), '52/compact');
  assert.equal(applyVersion(versions, changed, '54/alternate'), changed);
  assert.equal(versions.get('42/course-card').changes.length, 0);
  assert.deepEqual(versions.get('52/compact').changes, [{ target: 'primary-action', maxWidthPx: 380, paddingBlockPx: 6 }]);
  const chained = applyVersion(versions, changed, '56/chained');
  assert.equal(currentVersion(versions, undoVersion(versions, chained, '42/course-card'), '42/course-card'), '52/compact');
  assert.equal(indexObjects(rows.slice(1)).errors.get('52/compact'), 'missingBase');
});

test('the comparison example resolves its declared base, target and breakpoint after another revision is applied', () => {
  const { versions } = indexObjects([
    row(42, fixture),
    row(52, revision('alternate', '42/course-card')),
    row(54, revisionFixture),
  ]);
  const state = applyVersion(versions, readWorkspace(testStorage(), 'one'), '52/alternate');
  const candidate = versions.get('54/compact-button');
  const base = versions.get(candidate.base);
  assert.equal(currentVersion(versions, state, candidate.object), '52/alternate');
  assert.equal(base.id, '42/course-card');
  assert.equal(candidate.props.targets[candidate.target], '继续学习按钮');
  assert.deepEqual(candidate.changes.at(-1), { target: 'primary-action', maxWidthPx: 380, paddingBlockPx: 6 });
  assert.equal(applyVersion(versions, state, candidate.id), state);
});

test('a native quote includes a frozen target address, version and operating point', () => {
  const { versions } = indexObjects([row(42, fixture)]);
  const context = { 'Duty cycle': '60%', 'Switch-off time': '6 µs' };
  const quote = objectQuote(versions.get('42/buck'), 'inductor-current/switch-off', '关断拐点 · 60%', context);
  context['Duty cycle'] = '70%';
  assert.equal(quote.summary.label, 'Buck 变换器 · 关断拐点 · 60%');
  assert.match(quote.text, /Version: 42\/buck\nTarget: inductor-current\/switch-off/);
  assert.match(quote.text, /Duty cycle: 60%\nSwitch-off time: 6 µs/);
});

test('expansion shares live state, copies preserve their own state and restore by session', () => {
  const storage = testStorage();
  const original = setObjectValue(readWorkspace(storage, 'one'), '42/buck', 'duty', .6);
  const expanded = openPane(original, '42/buck');
  assert.deepEqual(openPane(expanded, '42/buck').panes, expanded.panes);
  const copied = openPane(expanded, '42/buck', '42/buck');
  const comparison = copied.panes.at(-1);
  const changed = setObjectValue(copied, '42/buck', 'duty', .7);
  assert.equal(changed.values[comparison.id].duty, .6);
  assert.equal(changed.values[expanded.panes[0].id].duty, .7);
  assert.ok(saveWorkspace(storage, 'one', changed));
  assert.equal(readWorkspace(storage, 'one').values[comparison.id].duty, .6);
  assert.deepEqual(readWorkspace(storage, 'two').panes, []);
  assert.equal(closePane(changed, comparison.id).values[comparison.id], undefined);
});

test('a comparison copied to the workspace keeps its experimental state and width', () => {
  const storage = testStorage();
  const state = setObjectValue(readWorkspace(storage, 'one'), '42/course-card', 'started', false);
  const snapshot = { started: true, '@preview-width': 381 };
  const copied = openPane(state, '42/course-card', '54/compact-button', snapshot);
  snapshot.started = false;
  const copy = copied.panes.at(-1);
  assert.equal(copy.version, '54/compact-button');
  assert.deepEqual(copied.values['42/course-card'], { started: false });
  assert.ok(saveWorkspace(storage, 'one', copied));
  assert.deepEqual(readWorkspace(storage, 'one').values[copy.id], { started: true, '@preview-width': 381 });
});

test('a saved group and its arrangement restore alongside preexisting workspace data', () => {
  const storage = testStorage();
  const legacy = {
    active: { '42/course-card': '54/compact-button' }, values: {},
    panes: [
      { id: '42/buck', object: '42/buck', x: 200, y: 20 },
      { id: '42/course-card', object: '42/course-card', x: 20, y: 60 },
      { id: 'copy-0', object: '42/course-card', version: '54/compact-button', x: 330, y: 200 },
    ],
    camera: { x: 20, y: 80, zoom: .7 }, nextId: 1,
  };
  assert.ok(saveWorkspace(storage, 'one', legacy));
  const state = readWorkspace(storage, 'one');
  assert.deepEqual(state, { ...legacy, groups: [], nextGroupId: 0, links: [], nextLinkId: 0, comments: [], nextCommentId: 0 });
  const selected = new Set(['42/buck', '42/course-card']);
  const sizes = new Map([
    ['42/buck', { width: 300, height: 200 }],
    ['42/course-card', { width: 250, height: 140 }],
  ]);
  const coordinates = value => value.panes.map(({ x, y }) => [x, y]);
  assert.deepEqual(coordinates(arrangePanes(state, selected, 'align-left', sizes)), [[20, 20], [20, 60], [330, 200]]);
  assert.deepEqual(coordinates(arrangePanes(state, selected, 'align-top', sizes)), [[200, 20], [20, 20], [330, 200]]);
  assert.deepEqual(coordinates(arrangePanes(state, selected, 'column', sizes)), [[20, 20], [20, 236], [330, 200]]);
  const row = arrangePanes(state, selected, 'row', sizes);
  assert.deepEqual(coordinates(row), [[286, 20], [20, 20], [330, 200]]);
  assert.equal(createGroup(row, new Set(['42/buck', 'missing']), 'A group'), row);
  const moved = movePanes(createGroup(row, selected, '  First comparison  '), selected, 40, -20);
  assert.deepEqual(coordinates(moved), [[326, 0], [60, 0], [330, 200]]);
  assert.ok(saveWorkspace(storage, 'one', moved));
  const restored = readWorkspace(storage, 'one');
  assert.deepEqual(restored.groups, [{ id: 0, title: 'First comparison', members: [...selected] }]);
  assert.equal(restored.nextGroupId, 1);
  assert.equal(removeGroup(restored, 0).panes.length, 3);
  assert.deepEqual(closePane(restored, '42/buck').groups, []);
  assert.deepEqual(closePane(restored, 'copy-0').groups, restored.groups);
});

test('version records group related candidates and preserve the selected branch and exact source edits', async () => {
  const original = await readFile(new URL('../examples/tex-canvas.md', import.meta.url), 'utf8');
  const candidate = await readFile(new URL('../examples/tex-canvas-revision.md', import.meta.url), 'utf8');
  const { versions } = indexObjects([row(42, original + '\n' + fixture), row(43, candidate), row(44, candidate)]);
  const objects = groupVersions(versions);
  assert.equal(objects.size, 3);
  const history = objects.get('42/ethanol');
  const [base, first, second] = history;
  assert.deepEqual(history.map(version => version.id), ['42/ethanol', '43/emphasize-hydroxyl', '44/emphasize-hydroxyl']);
  const diff = formatRevisionDiff(base, first);
  assert.equal(applyPatch(base.props.source + '\n', diff), first.props.source + '\n');
  assert.equal(formatRevisionDiff(first, second), '');
  const record = JSON.parse(exportHistory(history, first.id));
  assert.equal(record.current, first.id);
  assert.deepEqual(record.versions, history);
  assert.equal(record.versions[2].base, base.id);
});
