import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFetch } from '../utils/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);

  useEffect(() => {
    apiFetch('/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.accounts || []))
      .catch(() => {});
  }, []);

  const redirectByRole = (loggedInUser) => {
    const target = location.state?.from;
    if (target) return navigate(target, { replace: true });
    if (loggedInUser.role === 'agency') return navigate('/agency/dashboard', { replace: true });
    if (loggedInUser.role === 'admin') return navigate('/admin', { replace: true });
    return navigate('/', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name}!`, 'success');
      redirectByRole(user);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (acc) => {
    setBusy(true);
    try {
      const user = await login(acc.email, acc.password);
      showToast(`Signed in as ${acc.label}`, 'success');
      redirectByRole(user);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1 style={{ fontSize: '1.9rem', marginBottom: 6 }}>Sign in to TravelMate</h1>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 22, fontSize: '0.94rem' }}>
          Book tour packages, manage agency expeditions, or oversee the marketplace.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              className="input"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="input"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={busy}>
            <LogIn size={16} />
            {busy ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {demoAccounts.length > 0 && (
          <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.82rem',
                fontWeight: 700,
                color: 'var(--primary)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: 10,
              }}
            >
              <Sparkles size={14} /> One-Click Demo Accounts
            </div>
            <div className="demo-grid">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={busy}
                  className="btn btn-outline btn-sm"
                  style={{ justifyContent: 'space-between', textAlign: 'left' }}
                  onClick={() => handleDemoLogin(acc)}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{acc.name}</span>
                  <span className={`role-chip ${acc.role}`}>{acc.role}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <p style={{ marginTop: 20, fontSize: '0.9rem', color: 'var(--ink-muted)', textAlign: 'center' }}>
          New to TravelMate?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
