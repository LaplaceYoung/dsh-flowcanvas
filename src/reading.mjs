export const readingBatch = 32;

export function splitReading(rows, from) {
  const start = from === null
    ? Math.max(0, rows.length - readingBatch)
    : rows.findIndex(row => row.seq >= from);
  const hidden = start < 0 ? rows.length : start;
  return { hidden, visible: rows.slice(hidden) };
}

export function earlierReading(rows, hidden) {
  return rows[Math.max(0, hidden - readingBatch)]?.seq;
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
