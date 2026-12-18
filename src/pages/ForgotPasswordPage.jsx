import { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../api.js';
import Logo from '../components/Logo.jsx';
import { Alert, Field } from '../components/ui.jsx';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await auth.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <Logo />
        <h1>Forgot password</h1>
        {sent ? (
          <p className="muted">If that email is registered, a reset link has been sent. Check your inbox.</p>
        ) : (
          <>
            <p className="muted">Enter your account email and we’ll send you a reset link.</p>
            <Alert>{error}</Alert>
            <Field label="Email">
              <input
                className="input"
                type="email"
                autoComplete="username"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <button type="submit" className="btn primary block" disabled={busy}>
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
          </>
        )}
        <p className="small">
          <Link to="/login">Back to sign in</Link>
        </p>
      </form>
    </div>
  );
}