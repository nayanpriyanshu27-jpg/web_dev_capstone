import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('traveller');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [agencyDescription, setAgencyDescription] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await register({
        role,
        name,
        email,
        password,
        agencyName,
        agencyDescription,
        location,
        phone,
      });
      showToast('Account created! Welcome to TravelMate.', 'success');
      navigate(user.role === 'agency' ? '/agency/dashboard' : '/', { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <h1 style={{ fontSize: '1.9rem', marginBottom: 6 }}>Create your account</h1>
        <p style={{ color: 'var(--ink-muted)', marginBottom: 20, fontSize: '0.94rem' }}>
          Join as a Traveller to book expeditions, or register as an Agency to publish tours.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 18 }}>
          <button
            type="button"
            className={`btn ${role === 'traveller' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setRole('traveller')}
          >
            Traveller
          </button>
          <button
            type="button"
            className={`btn ${role === 'agency' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setRole('agency')}
          >
            Tour Agency
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              className="input"
              required
              placeholder="Elena Rostova"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {role === 'agency' && (
            <>
              <div className="field">
                <label htmlFor="reg-agency">Agency Name</label>
                <input
                  id="reg-agency"
                  className="input"
                  required
                  placeholder="Horizon Expeditions"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="reg-agency-desc">Agency Bio</label>
                <textarea
                  id="reg-agency-desc"
                  className="textarea"
                  rows={2}
                  placeholder="What makes your tours special?"
                  value={agencyDescription}
                  onChange={(e) => setAgencyDescription(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              className="input"
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="field">
              <label htmlFor="reg-location">City / Country</label>
              <input
                id="reg-location"
                className="input"
                placeholder="Mumbai, India"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="reg-phone">Phone</label>
              <input
                id="reg-phone"
                className="input"
                placeholder="+91 98100 00000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="reg-password">Password (min 6 characters)</label>
            <input
              id="reg-password"
              className="input"
              type="password"
              minLength={6}
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-accent" disabled={busy}>
            <UserPlus size={16} />
            {busy ? 'Creating Account...' : `Register as ${role === 'agency' ? 'Agency' : 'Traveller'}`}
          </button>
        </form>

        <p style={{ marginTop: 18, fontSize: '0.9rem', color: 'var(--ink-muted)', textAlign: 'center' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 700 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
