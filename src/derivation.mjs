import { z } from 'zod';
import { dataPlot, plotSnapshot, samplePositions } from './data-plot.mjs';

export const derivationFence = 'stem-derive';
const title = z.string().trim().min(1).max(100);
const derivation = z.strictObject({
  title,
  plot: dataPlot,
  steps: z.array(z.strictObject({
    name: title,
    prose: z.string().trim().min(1).max(1200),
    tex: z.array(z.string().trim().min(1).max(1500)).min(1).max(3),
    at: z.number(),
  })).min(2).max(5),
}).superRefine(({ plot, steps }, context) => {
  const positions = new Set(samplePositions(plot.panels));
  const names = new Set();
  for (const [index, step] of steps.entries()) {
    if (names.has(step.name)) context.addIssue({
      code: 'custom', path: ['steps', index, 'name'], message: 'Use unique step names.',
    });
    names.add(step.name);
    if (!positions.has(step.at)) context.addIssue({
      code: 'custom', path: ['steps', index, 'at'], message: 'Use an x coordinate present in the plot.',
    });
  }
});

export function parseDerivation(code) {
  if (code.length > 54_000) throw new Error('Derivation exceeds the 54,000 character limit.');
  let input;
  try { input = JSON.parse(code); }
  catch { throw new Error('Use valid JSON in the stem-derive fence.'); }
  const result = derivation.safeParse(input);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new Error([issue.path.join('.'), issue.message].filter(Boolean).join(' · '));
}

export function derivationQuote(guide, index, position, label) {
  const step = guide.steps[index];
  const checkpoint = plotSnapshot(guide.plot, step.at);
  return {
    text: JSON.stringify({
      derivation: guide.title,
      step: { name: step.name, explanation: step.prose, equations: step.tex },
      checkpoint,
      ...(position !== step.at ? { inspectedSample: plotSnapshot(guide.plot, position) } : {}),
    }, null, 2),
    summary: {
      label, title: step.name, detail: guide.title,
      body: [checkpoint.x.label, checkpoint.x.value, checkpoint.x.unit].filter(value => value !== undefined).join(' '),
    },
  };
}
