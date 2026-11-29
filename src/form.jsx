import { useId, useState } from 'react';
import { formQuote } from './form.mjs';

function Field({ field, value, change }) {
  const label = field.unit ? field.label + ' (' + field.unit + ')' : field.label;
  if (field.type === 'toggle') return <label className="stem-lab-toggle">
    <input type="checkbox" name={field.id} checked={value} onChange={event => change(event.currentTarget.checked)} />{label}
  </label>;
  const update = event => change(event.currentTarget.value);
  return <label className="stem-form-field">
    <span>{label}</span>
    {field.type === 'choice'
      ? <select name={field.id} value={value} onChange={update}>{field.options.map(option =>
        <option key={option.value} value={option.value}>{option.label}</option>)}</select>
      : field.type === 'number'
        ? <input type="number" name={field.id} value={value} min={field.min} max={field.max} step="any" required onChange={update} />
        : <input type="text" name={field.id} value={value} maxLength={240} required={field.required} onChange={update} />}
  </label>;
}

export function Form({ spec, words, inputActions }) {
  const id = useId();
  const [values, setValues] = useState({});
  const [notice, setNotice] = useState('');

  function draft(event) {
    event.preventDefault();
    if (!inputActions) return;
    const action = spec.actions.find(action => action.id === event.nativeEvent.submitter?.value) ?? spec.actions[0];
    const controls = event.currentTarget.elements;
    for (const id of action.fields) {
      const control = controls.namedItem(id);
      if (!control.reportValidity()) {
        setNotice(words.formInvalid);
        return;
      }
      if (control.required && control.type === 'text' && !control.value.trim()) {
        control.focus();
        setNotice(words.formInvalid);
        return;
      }
    }
    const quote = formQuote(spec, action, values, words.formLabel);
    if (!quote) setNotice(words.formInvalid);
    else setNotice(inputActions.insertQuote(quote.text, quote.summary) ? words.drafted : words.tryAgain);
  }

  return <form className="stem-form" aria-labelledby={id} noValidate onSubmit={draft} onReset={event => {
      event.preventDefault();
      setValues({});
      setNotice('');
    }}>
    <div className="stem-lab-heading">
      <h3 id={id}>{spec.title}</h3>
      <button type="reset" disabled={!Object.keys(values).length}>{words.resetLab}</button>
    </div>
    <div className="stem-lab-controls">
      {spec.fields.map(field => <Field key={field.id} field={field} value={Object.hasOwn(values, field.id) ? values[field.id] : field.initial}
        change={value => {
          setValues(previous => ({ ...previous, [field.id]: value }));
          setNotice('');
        }} />)}
    </div>
    {inputActions && <div className="stem-canvas-actions">
      {spec.actions.map(action => <button type="submit" key={action.id} value={action.id}>{action.label}</button>)}
      <p className="stem-canvas-note" role="status">{notice || words.formHint}</p>
    </div>}
  </form>;
}
