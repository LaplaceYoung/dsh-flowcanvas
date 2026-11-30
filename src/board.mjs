import { fromMarkdown } from 'mdast-util-from-markdown';
import { z } from 'zod';

const nonblank = max => z.string().trim().min(1).max(max);
const seq = z.number().int().nonnegative();
const replyLanguage = z.enum(['tikz', 'stem-topology', 'stem-plot', 'stem-chart', 'stem-derive', 'stem-sheet',
  'stem-lab', 'stem-form', 'a2ui', 'ag-ui-progress', 'diff']);
const webAddress = nonblank(2048).refine(value => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
});
export const canvasMaterial = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('website'), url: webAddress }),
  z.object({ kind: z.literal('file'), path: nonblank(1024) }),
  z.object({ kind: z.literal('diff'), seq, turn: seq, index: seq, path: nonblank(1024) }),
  z.object({ kind: z.literal('reply'), seq, index: seq, lang: replyLanguage, title: nonblank(100) }),
]);
const source = z.discriminatedUnion('kind', [
  ...canvasMaterial.options,
  z.object({ kind: z.literal('object'), address: nonblank(72), version: nonblank(72) }),
]);
export const canvasComment = z.object({
  id: seq,
  title: nonblank(1024),
  source,
  selection: z.object({
    excerpt: nonblank(1200).optional(),
    version: nonblank(300).optional(),
    lines: nonblank(100).optional(),
    region: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]).optional(),
  }).optional(),
  text: nonblank(1600),
});

export const maxComments = 32;
const maxBatchChars = 20_000;

export function materialLabel(material) {
  if (material.kind === 'reply') return material.title;
  if (material.kind === 'website') {
    const url = new URL(material.url);
    return url.host + (url.pathname === '/' ? '' : url.pathname);
  }
  return material.path;
}

export function replyFences(row) {
  if (row.role !== 'assistant' || row.streaming) return [];
  return fromMarkdown(row.text).children.flatMap((node, index) =>
    node.type === 'code' && replyLanguage.safeParse(node.lang).success
      ? [{ code: node.value, lang: node.lang, index }]
      : []);
}

export function replyMaterial(row, fences, { lang, code }) {
  const match = fences.find(fence => fence.lang === lang && fence.code === code);
  if (!match) return undefined;
  let title = lang;
  if (code.length < 24_000 && code.startsWith('{')) {
    try {
      const value = JSON.parse(code);
      if (typeof value?.title === 'string' && value.title.trim()) title = value.title.trim().slice(0, 100);
    } catch {}
  }
  return { kind: 'reply', seq: row.seq, lang, index: match.index, title };
}

export function boardChanges(entries) {
  return entries.flatMap(({ event }) => event.type === 'workspace/changes' && Number.isSafeInteger(event.seq) &&
    Number.isSafeInteger(event.data?.turn) && event.data.turn > 0 ? [{ seq: event.seq, turn: event.data.turn }] : []).reverse();
}

export function changeUrl(kind, sessionId, seq, index) {
  const params = new URLSearchParams({ sessionId, seq: String(seq) });
  if (index !== undefined) params.set('index', String(index));
  return 'api/changes.' + kind + '?' + params;
}

export function addComment(state, comment) {
  const result = canvasComment.safeParse({ ...comment, id: state.nextCommentId });
  if (!result.success || state.comments.length >= maxComments) return state;
  return { ...state, comments: [...state.comments, result.data], nextCommentId: state.nextCommentId + 1 };
}

export function changeComment(state, id, text) {
  const result = nonblank(1600).safeParse(text);
  if (!result.success) return state;
  return { ...state, comments: state.comments.map(note => note.id === id ? { ...note, text: result.data } : note) };
}

export function deleteComment(state, id) {
  return { ...state, comments: state.comments.filter(note => note.id !== id) };
}

export function batchQuote(comments, label, empty, tooLarge) {
  if (!comments.length) return { error: empty };
  const text = JSON.stringify({ canvasComments: comments }, null, 2);
  if (text.length > maxBatchChars) return { error: tooLarge };
  return { text, summary: {
    label, title: comments.length === 1 ? comments[0].title : String(comments.length),
    body: comments.slice(0, 3).map(note => note.text).join(' · ').slice(0, 250),
  } };
}
