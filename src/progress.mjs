import jsonPatch from 'fast-json-patch';
import { z } from 'zod';

export const progressFence = 'ag-ui-progress';
const id = z.string().min(1).max(160);
const text = z.string().min(1).max(240);
const presentation = z.strictObject({
  title: text.optional(),
  detail: text.optional(),
  percent: z.number().min(0).max(100).optional(),
});
const field = z.enum(['/title', '/detail', '/percent']);
const patch = z.discriminatedUnion('op', [
  z.object({ op: z.literal('remove'), path: field }),
  z.object({ op: z.enum(['add', 'replace', 'test']), path: field, value: z.union([text, z.number()]) }),
  z.object({ op: z.enum(['move', 'copy']), path: field, from: field }),
]);
const events = z.discriminatedUnion('type', [
  z.object({ type: z.literal('RUN_STARTED'), threadId: id, runId: id }),
  z.object({ type: z.literal('RUN_FINISHED'), threadId: id, runId: id,
    outcome: z.object({ type: z.enum(['success', 'interrupt']) }).optional() }),
  z.object({ type: z.literal('RUN_ERROR'), message: text }),
  z.object({ type: z.enum(['STEP_STARTED', 'STEP_FINISHED']), stepName: text }),
  z.object({ type: z.literal('STATE_SNAPSHOT'), snapshot: presentation }),
  z.object({ type: z.literal('STATE_DELTA'), delta: z.array(patch).max(16) }),
]);

export function projectProgress(code, streaming) {
  const result = { status: 'pending', state: {}, steps: new Map(), problem: null };
  if (code.length > 24_000) return { ...result, problem: 'limit' };
  const lines = code.split('\n');
  let run;
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    const lineNumber = index + 1;
    let data;
    try {
      data = JSON.parse(line);
    } catch {
      if (streaming && lineNumber === lines.length) break;
      return { ...result, problem: lineNumber };
    }
    if (lineNumber > 100) return { ...result, problem: 'limit' };
    const parsed = events.safeParse(data);
    if (!parsed.success) return { ...result, problem: lineNumber };
    const event = parsed.data;
    if (event.type === 'RUN_STARTED' && !run) {
      run = event;
      result.status = 'running';
      continue;
    }
    if (result.status !== 'running') return { ...result, problem: lineNumber };
    switch (event.type) {
      case 'STATE_SNAPSHOT':
        result.state = event.snapshot;
        break;
      case 'STATE_DELTA':
        try {
          const next = jsonPatch.applyPatch(result.state, event.delta, true, false, true).newDocument;
          result.state = presentation.parse(next);
        } catch {
          return { ...result, problem: lineNumber };
        }
        break;
      case 'STEP_STARTED':
        if (result.steps.has(event.stepName)) return { ...result, problem: lineNumber };
        result.steps.set(event.stepName, false);
        break;
      case 'STEP_FINISHED':
        if (result.steps.get(event.stepName) !== false) return { ...result, problem: lineNumber };
        result.steps.set(event.stepName, true);
        break;
      case 'RUN_FINISHED':
        if (event.runId !== run.runId || event.threadId !== run.threadId) return { ...result, problem: lineNumber };
        result.status = event.outcome?.type === 'interrupt' ? 'paused' : 'finished';
        break;
      case 'RUN_ERROR':
        result.status = 'failed';
        result.error = event.message;
        break;
      default:
        return { ...result, problem: lineNumber };
    }
  }
  if (!streaming && (result.status === 'pending' || result.status === 'running')) result.status = 'incomplete';
  return result;
}
