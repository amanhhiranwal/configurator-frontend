import { useEffect, useState } from 'react';
import { auth } from '../api.js';
import { Alert, Field } from './ui.jsx';

export default function ChangePasswordModal({ onClose }) {
  const [values, setValues] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError('');
    if (values.next !== values.confirm) return setErrors({ confirm: 'Passwords do not match' });
    setSaving(true);
    try {
      await auth.changePassword(values.current, values.next);
      setDone(true);
    } catch (err) {
      if (err.details && typeof err.details === 'object') setErrors(err.details);
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2>Change password</h2>
        {done ? (
          <>
            <p className="muted">Your password has been updated.</p>
            <div className="modal-actions">
              <button type="button" className="btn primary" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            <Alert>{formError}</Alert>
            <Field label="Current password" required error={errors.current_password}>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                autoFocus
                value={values.current}
                onChange={set('current')}
              />
            </Field>
            <Field label="New password" required error={errors.new_password} hint="At least 8 characters">
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                value={values.next}
                onChange={set('next')}
              />
            </Field>
            <Field label="Confirm new password" required error={errors.confirm}>
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                value={values.confirm}
                onChange={set('confirm')}
              />
            </Field>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={saving}>
                {saving ? 'Saving…' : 'Update password'}
              </button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}