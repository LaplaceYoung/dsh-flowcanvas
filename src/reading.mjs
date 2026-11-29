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
