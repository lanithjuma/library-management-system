import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { postJson } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const { signIn, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname ?? '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to={from} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const data = await postJson('/auth/register', {
        name: name.trim(),
        email: email.trim(),
        password,
      });
      signIn(data.access_token); // registering also logs you in; JWT goes to localStorage
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <section className="auth">
      <h1>Create an account</h1>
      <form onSubmit={handleSubmit} className="form">
        <label className="field">
          <span>Name</span>
          <input type="text" required autoComplete="name" value={name}
            onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Email</span>
          <input type="email" required autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Password (8+ characters)</span>
          <input type="password" required minLength={8} maxLength={72} autoComplete="new-password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="state error" role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Register'}
        </button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login" state={location.state}>Log in</Link>
      </p>
    </section>
  );
}
