import { createTwoFilesPatch } from 'diff';

export function groupVersions(versions) {
  const objects = new Map();
  for (const version of versions.values()) {
    if (!version.base) objects.set(version.object, []);
    objects.get(version.object)?.push(version);
  }
  return objects;
}

export function formatRevisionDiff(base, candidate) {
  const tex = candidate.renderer === 'tikz';
  const extension = tex ? '.tex' : '.json';
  const source = version => (tex ? version.props.source : JSON.stringify(version.changes, null, 2)) + '\n';
  const before = source(base);
  const after = source(candidate);
  if (before === after) return '';
  return createTwoFilesPatch(base.id + extension, candidate.id + extension, before, after, '', '', {
    context: 2, timeout: 100, maxEditLength: 1_200,
  });
}

export function exportHistory(history, active) {
  const [original] = history;
  return JSON.stringify({ schema: 1, object: original.object, current: active, versions: history }, null, 2) + '\n';
}
