import { useMemo } from 'react';
import { DisclosureSummary } from './disclosure.jsx';
import { FenceCodeBlock } from '@deepseek-ai/dsh-client-ui-primitives';
import { progressFence, projectProgress } from './progress.mjs';

export function Progress({ code, streaming, words, labels }) {
  const run = useMemo(() => projectProgress(code, streaming), [code, streaming]);
  const { title, detail, percent } = run.state;
  const name = title ?? words.progressTitle;
  return <section className="stem-progress" aria-label={name}>
    <p className="stem-progress-heading"><strong>{name}</strong> <span role="status">{run.problem
      ? run.problem === 'limit' ? words.progressLimit : words.progressError + ' ' + run.problem
      : words.progressStatus[run.status]}</span></p>
    {detail && <p>{detail}</p>}
    {typeof percent === 'number' && <div className="stem-progress-meter">
      <progress aria-label={name} value={percent} max={100} /> <span>{percent}%</span>
    </div>}
    {run.steps.size > 0 && <ul>{[...run.steps].map(([step, done]) => <li key={step}>
      {step} <span>{done ? words.stepDone : run.status === 'running' && !run.problem ? words.stepRunning : words.stepIncomplete}</span>
    </li>)}</ul>}
    {run.error && <p>{run.error}</p>}
    {!streaming && <details>
      <DisclosureSummary>{words.progressSource}</DisclosureSummary>
      <FenceCodeBlock lang={progressFence} code={code} labels={labels.code} />
    </details>}
  </section>;
}
