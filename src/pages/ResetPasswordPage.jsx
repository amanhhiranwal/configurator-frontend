import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { auth } from '../api.js';
import Logo from '../components/Logo.jsx';
import { Alert, Field } from '../components/ui.jsx';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErrors({});
    setFormError('');
    if (password !== confirm) return setErrors({ confirm: 'Passwords do not match' });
    setBusy(true);
    try {
      await auth.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      if (err.details?.new_password) setErrors({ password: err.details.new_password });
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <Logo />
        <h1>Set a new password</h1>
        {!token ? (
          <Alert>This reset link is invalid.</Alert>
        ) : done ? (
          <p className="muted">Your password has been updated. You can sign in now.</p>
        ) : (
          <>
            <Alert>{formError}</Alert>
            <Field label="New password" error={errors.password} hint="At least 8 characters">
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Field label="Confirm password" error={errors.confirm}>
              <input
                className="input"
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </Field>
            <button type="submit" className="btn primary block" disabled={busy}>
              {busy ? 'Saving…' : 'Update password'}
            </button>
          </>
        )}
        <p className="small">
          <Link to="/login">Go to sign in</Link>
        </p>
      </form>
    </div>
  );
}