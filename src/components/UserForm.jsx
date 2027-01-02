import { useState, useEffect } from 'react';
import { users } from '../api.js';
import { Alert, Field } from './ui.jsx';

// Create or edit a user. `isSelf` locks the fields the API refuses to change on your own account.
export default function UserForm({ row, types, isSelf, onClose, onSaved }) {
  const isNew = !row;
  const [values, setValues] = useState({
    name: row?.name ?? '',
    email: row?.email ?? '',
    password: '',
    user_type: row?.user_type ?? 'users',
    is_active: row?.is_active ?? true,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) =>
    setValues((v) => ({
      ...v,
      [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }));

    useEffect(() => {
  const onKey = (e) => e.key === 'Escape' && onClose();
  document.addEventListener('keydown', onKey);
  return () => document.removeEventListener('keydown', onKey);
}, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      const body = { name: values.name, email: values.email };
      if (values.password) body.password = values.password;
      if (!isSelf) {
        body.user_type = values.user_type;
        body.is_active = values.is_active;
      }
      if (isNew) await users.create({ ...body, password: values.password });
      else await users.update(row.id, body);
      onSaved();
    } catch (err) {
      if (err.details && typeof err.details === 'object') setErrors(err.details);
      setFormError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2>{isNew ? 'Add user' : 'Edit user'}</h2>
        <Alert>{formError}</Alert>

        <Field label="Name" required error={errors.name}>
          <input className="input" value={values.name} onChange={set('name')} autoFocus />
        </Field>
        <Field label="Email" required error={errors.email}>
          <input className="input" type="email" value={values.email} onChange={set('email')} />
        </Field>
        <Field
          label="Password"
          required={isNew}
          error={errors.password}
          hint={isNew ? 'At least 8 characters' : 'Leave blank to keep the current password'}
        >
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={set('password')}
          />
        </Field>
        <Field
          label="User type"
          required
          error={errors.user_type}
          hint={isSelf ? 'You cannot change your own user type' : undefined}
        >
          <select
            className="input"
            value={values.user_type}
            onChange={set('user_type')}
            disabled={isSelf}
          >
            {types.map((t) => (
              <option key={t.id} value={t.name}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <label className="field check">
          <input
            type="checkbox"
            checked={values.is_active}
            onChange={set('is_active')}
            disabled={isSelf}
          />
          <span>Active</span>
          {isSelf && <span className="hint">You cannot deactivate your own account</span>}
        </label>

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
