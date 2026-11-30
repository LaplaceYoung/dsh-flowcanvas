import { useId, useMemo, useState } from 'react';
import { DisclosureSummary } from './disclosure.jsx';
import { FenceCodeBlock, FenceMathBlock, MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives';
import { DataPlot } from './data-plot.jsx';
import { derivationQuote, parseDerivation } from './derivation.mjs';

function DerivationText({ step, labels }) {
  return <>
    <MarkdownText text={step.prose} labels={labels} omitHtml />
    {step.tex.map((code, index) => <div key={index} className="stem-derivation-equation"><FenceMathBlock code={code} /></div>)}
  </>;
}

function Derivation({ guide, words, labels, inputActions }) {
  const id = useId();
  const [index, setStep] = useState(0);
  const [position, setSelected] = useState(guide.steps[0].at);
  const [showAll, setShowAll] = useState(false);
  const [notice, setNotice] = useState('');
  const step = guide.steps[index];
  const checkpoint = [guide.plot.x.label, step.at, guide.plot.x.unit]
    .filter(value => value !== undefined).join(' ');

  function setPosition(value) {
    setSelected(value);
    setNotice('');
  }
  function reference() {
    const quote = derivationQuote(guide, index, position, words.derivationStep);
    setNotice(inputActions.insertQuote(quote.text, quote.summary) ? words.drafted : words.tryAgain);
  }

  return <section className="stem-derivation" aria-labelledby={id}>
    <h3 id={id} className="stem-derivation-title">{guide.title}</h3>
    <fieldset className="stem-derivation-steps">
      <legend>{words.derivationSteps}</legend>
      <div>
        {guide.steps.map(({ name, at }, i) => <label key={name} id={id + '-step-' + i}>
          <input type="radio" name={id} checked={i === index} onChange={() => {
            setStep(i);
            setPosition(at);
          }} />
          <span>{name}</span>
        </label>)}
      </div>
    </fieldset>
    <div className="stem-derivation-layout">
      <div className="stem-derivation-active" role="group" aria-labelledby={id + '-step-' + index}>
        <DerivationText {...{ step, labels }} />
        <div className="stem-canvas-actions">
          <button type="button" onClick={() => setPosition(step.at)}>
            {words.derivationCheckpoint} · {checkpoint}
          </button>
          {inputActions && <button type="button" onClick={reference}>{words.derivationReference}</button>}
          {notice && <span className="stem-canvas-note" role="status">{notice}</span>}
        </div>
      </div>
      <DataPlot spec={guide.plot} selection={{ position, setPosition }} {...{ words }} />
    </div>
    <details className="stem-canvas-disclosure stem-derivation-overview" onToggle={event => setShowAll(event.currentTarget.open)}>
      <DisclosureSummary>{words.derivationFull}</DisclosureSummary>
      {showAll && <ol>
        {guide.steps.map(step => <li key={step.name}>
          <h4>{step.name}</h4>
          <DerivationText {...{ step, labels }} />
        </li>)}
      </ol>}
    </details>
  </section>;
}

export function DerivationFence({ code, streaming, words, labels, inputActions }) {
  const result = useMemo(() => {
    if (streaming) return null;
    try { return { guide: parseDerivation(code) }; }
    catch (error) { return { error: error.message }; }
  }, [code, streaming]);
  if (!result) return <p role="status">{words.pending}</p>;
  return result.guide ? <Derivation key={code} guide={result.guide} {...{ words, labels, inputActions }} /> : <>
    <p role="status">{words.derivationError} · {result.error}</p>
    <FenceCodeBlock lang="json" code={code} labels={labels.code} diff={false} />
  </>;
}
