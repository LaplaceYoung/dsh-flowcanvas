export const readingBatch = 32;

export function splitReading(rows, from, historical = null) {
  const recent = from === null
    ? Math.max(0, rows.length - readingBatch)
    : rows.findIndex(row => row.seq >= from);
  const start = recent < 0 ? rows.length : recent;
  const focus = historical === null ? -1 : rows.findIndex(row => row.seq === historical);
  if (focus < 0 || focus >= start) return [{ start, end: rows.length }];
  const first = Math.max(0, focus - Math.floor(readingBatch / 2));
  const end = Math.min(start, first + readingBatch);
  if (end === start) return [{ start: first, end: rows.length }];
  return [{ start: first, end }, { start, end: rows.length }];
}

export function earlierReading(rows, start, previousEnd, count = readingBatch) {
  return rows[Math.max(previousEnd, start - count)]?.seq;
}

export function searchReading(rows, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const matches = [];
  for (let index = rows.length - 1; index >= 0 && matches.length < 60; index--) {
    const row = rows[index];
    const text = row.text.replace(/\s+/g, ' ');
    const start = text.toLowerCase().indexOf(needle);
    if (start < 0) continue;
    const left = Math.max(0, start - 32);
    const right = Math.min(text.length, start + needle.length + 80);
    matches.push({ row, excerpt: (left ? '…' : '') + text.slice(left, right) + (right < text.length ? '…' : '') });
  }
  return matches;
}
