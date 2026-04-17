import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

const API = 'http://127.0.0.1:8000/api';

export default function ResetPassword() {
  const [cin, setCin] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/reset-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cin, token, new_password: newPassword }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage('✅ Mot de passe réinitialisé avec succès !');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setMessage(data.error || 'Erreur lors de la réinitialisation');
      }
    } catch {
      setMessage('Impossible de contacter le serveur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Navbar />
      <div className="app-body" style={{ maxWidth: 420, margin: '80px auto' }}>
        <h1 style={{ textAlign: 'center', marginBottom: 8 }}>Réinitialiser le mot de passe</h1>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">CIN</label>
            <input className="form-input" value={cin} onChange={e => setCin(e.target.value)} required />
          </div>

          <div className="form-group">
            <label className="form-label">Token de réinitialisation</label>
            <input className="form-input" value={token} onChange={e => setToken(e.target.value)} required />
          </div>

          <div className="form-group">
            <label className="form-label">Nouveau mot de passe</label>
            <input
              className="form-input"
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Réinitialisation...' : 'Changer le mot de passe'}
          </button>
        </form>

        {message && <div style={{ marginTop: 20, padding: 16, background: '#fefce8', borderRadius: 12 }}>{message}</div>}

        <p style={{ textAlign: 'center', marginTop: 24 }}>
          <a href="/login" style={{ color: '#1d4ed8' }}>← Retour à la connexion</a>
        </p>
      </div>
    </div>
  );
}