import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../ThemeContext';

const API = 'http://127.0.0.1:8000/api';

export default function Login() {
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const [form, setForm]       = useState({ cin: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [alert, setAlert]     = useState(null);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.cin.trim()) e.cin      = 'CIN is required.';
    if (!form.password)   e.password = 'Password is required.';
    return e;
  };

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setErrors(err => ({ ...err, [e.target.name]: '' }));
    setAlert(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const res  = await fetch(`${API}/auth/login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cin: form.cin, password: form.password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('access_token',  data.tokens.access);
        localStorage.setItem('refresh_token', data.tokens.refresh);
        localStorage.setItem('user', JSON.stringify(data.user));
        navigate('/home');
      } else {
        setAlert(data.error || 'Invalid credentials.');
      }
    } catch {
      setAlert('Cannot reach the server. Is Django running on port 8000?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">

      {/* LEFT */}
      <div className="auth-left">
        <div className="auth-left-line" />
        <div className="auth-logo">
          <div className="auth-logo-mark">F</div>
          FinTrack
        </div>
        <div className="auth-hero">
          <h1>Track every<br /><em>transaction</em><br />with clarity.</h1>
        </div>
        <div className="auth-footer-text"></div>
      </div>

      {/* RIGHT */}
      <div className="auth-right">
        <button className="theme-toggle" onClick={toggle} title="Toggle theme">
          {theme === 'light' ? '☽' : '○'}
        </button>

        <div className="auth-card">
          <h2 className="auth-card-title">Sign in</h2>
          <p className="auth-card-sub">
            No account? <Link to="/register">Create one</Link>
          </p>
          <p className="auth-card-sub">
            <Link to="/forgot-password">Forgot your password?</Link>
          </p>


          {alert && <div className="alert alert-error">{alert}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label">CIN</label>
              <input
                className={`form-input ${errors.cin ? 'error' : ''}`}
                name="cin" type="text" placeholder="ex: 12345678"
                value={form.cin} onChange={handleChange}
                autoFocus autoComplete="username"
              />
              {errors.cin && <p className="form-error">{errors.cin}</p>}
            </div>

            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label">Password</label>
              <input
                className={`form-input ${errors.password ? 'error' : ''}`}
                name="password" type="password" placeholder="••••••••"
                value={form.password} onChange={handleChange}
                autoComplete="current-password"
              />
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading && <span className="btn-loader" />}
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}