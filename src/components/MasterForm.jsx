import { useState } from 'react';
import { api } from '../api.js';

function initialValues(master, row) {
  const v = {};
  for (const f of master.fields) {
    v[f.name] =
      row.id !== undefined
        ? (row[f.name] ?? '')
        : (f.default ?? (f.type === 'boolean' ? false : ''));
  }
  for (const l of master.links) v[l.name] = row[l.name] ?? [];
  return v;
}

export default function MasterForm({ master, masters, refs, row, onClose, onSaved }) {
  const isNew = row.id === undefined;
  const [values, setValues] = useState(() => initialValues(master, row));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (name, value) => setValues((v) => ({ ...v, [name]: value }));

  const toggleLink = (name, id) =>
    setValues((v) => ({
      ...v,
      [name]: v[name].includes(id)
        ? v[name].filter((x) => x !== id)
        : [...v[name], id].sort((a, b) => a - b),
    }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      if (isNew) await api.create(master.key, values);
      else await api.update(master.key, row.id, values);
      onSaved();
    } catch (err) {
      if (err.details && typeof err.details === 'object' && !err.details.constraint)
        setErrors(err.details);
      setFormError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>
          {isNew ? `Add ${master.singular.toLowerCase()}` : `Edit ${master.singular.toLowerCase()}`}
        </h2>

        {formError && <div className="alert">{formError}</div>}

        {master.fields.map((f) => (
          <label key={f.name} className={f.type === 'boolean' ? 'field check' : 'field'}>
            {f.type === 'boolean' ? (
              <>
                <input
                  type="checkbox"
                  checked={!!values[f.name]}
                  onChange={(e) => set(f.name, e.target.checked)}
                />
                <span>{f.label}</span>
              </>
            ) : (
              <>
                <span className="label">
                  {f.label}
                  {f.required && ' *'}
                </span>
                {f.type === 'textarea' ? (
                  <textarea
                    className="input"
                    rows={3}
                    value={values[f.name]}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                ) : f.type === 'select' ? (
                  <select
                    className="input"
                    value={values[f.name]}
                    onChange={(e) => set(f.name, e.target.value)}
                  >
                    <option value="">Select…</option>
                    {f.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="input"
                    type={f.type === 'number' ? 'number' : 'text'}
                    step={f.type === 'number' ? 'any' : undefined}
                    min={f.min}
                    max={f.max}
                    value={values[f.name]}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                )}
                {f.hint && <span className="hint">{f.hint}</span>}
              </>
            )}
            {errors[f.name] && <span className="error">{errors[f.name]}</span>}
          </label>
        ))}

        {master.links.map((l) => {
          const target = masters.find((m) => m.key === l.ref);
          return (
            <div key={l.name} className="field">
              <span className="label">{l.label}</span>
              <div className="chips">
                {(refs[l.ref] ?? []).map((opt) => (
                  <label
                    key={opt.id}
                    className={values[l.name].includes(opt.id) ? 'chip on' : 'chip'}
                  >
                    <input
                      type="checkbox"
                      checked={values[l.name].includes(opt.id)}
                      onChange={() => toggleLink(l.name, opt.id)}
                    />
                    {String(opt[target.displayField]).replace(/^Grade /, '')}
                  </label>
                ))}
              </div>
            </div>
          );
        })}

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
