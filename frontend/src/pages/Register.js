import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../ThemeContext';

const API = 'http://127.0.0.1:8000/api';

export default function Register() {
  const navigate = useNavigate();
  const { theme, toggle } = useTheme();
  const [form, setForm]       = useState({ cin: '', email: '', phone_number: '', password: '' });
  const [errors, setErrors]   = useState({});
  const [alert, setAlert]     = useState(null);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.cin.trim())          e.cin          = 'CIN is required.';
    if (!form.email.trim())        e.email        = 'Email is required.';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email.';
    if (!form.phone_number.trim()) e.phone_number = 'Phone number is required.';
    if (!form.password)            e.password     = 'Password is required.';
    else if (form.password.length < 6) e.password = 'Minimum 6 characters.';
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
      const res = await fetch(`${API}/auth/register/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cin:          form.cin,
          email:        form.email,
          phone_number: form.phone_number,
          password:     form.password,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('access_token',  data.tokens.access);
        localStorage.setItem('refresh_token', data.tokens.refresh);
        localStorage.setItem('user', JSON.stringify(data.user));
        navigate('/home');
      } else {
        const firstKey = Object.keys(data)[0];
        const msg = Array.isArray(data[firstKey]) ? data[firstKey][0] : data[firstKey];
        setAlert(msg || 'Registration failed.');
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
          <div className="auth-hero-tag">Get Started</div>
          <h1>Your finances,<br /><em>organised</em><br />from day one.</h1>
        </div>
        <div className="auth-footer-text"></div>
      </div>

      {/* RIGHT */}
      <div className="auth-right">
        <button className="theme-toggle" onClick={toggle} title="Toggle theme">
          {theme === 'light' ? '☽' : '○'}
        </button>

        <div className="auth-card">
          <h2 className="auth-card-title">Create account</h2>
          <p className="auth-card-sub">
            Already have one? <Link to="/login">Sign in</Link>
          </p>

          {alert && <div className="alert alert-error">{alert}</div>}

          <form onSubmit={handleSubmit} noValidate>

            <div className="form-group">
              <label className="form-label">CIN</label>
              <input
                className={`form-input ${errors.cin ? 'error' : ''}`}
                name="cin" type="text" placeholder="ex: 12345678"
                value={form.cin} onChange={handleChange} autoFocus
              />
              {errors.cin && <p className="form-error">{errors.cin}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                className={`form-input ${errors.email ? 'error' : ''}`}
                name="email" type="email" placeholder="ahmed@example.com"
                value={form.email} onChange={handleChange}
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                className={`form-input ${errors.phone_number ? 'error' : ''}`}
                name="phone_number" type="tel" placeholder="ex: 22334455"
                value={form.phone_number} onChange={handleChange}
              />
              {errors.phone_number && <p className="form-error">{errors.phone_number}</p>}
            </div>

            <div className="form-group" style={{ marginBottom: 24 }}>
              <label className="form-label">Password</label>
              <input
                className={`form-input ${errors.password ? 'error' : ''}`}
                name="password" type="password" placeholder="min. 6 characters"
                value={form.password} onChange={handleChange}
              />
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading && <span className="btn-loader" />}
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
}