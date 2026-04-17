import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

const API = 'http://127.0.0.1:8000/api';

export default function ForgotPassword() {
  const [cin, setCin] = useState('');
  const [message, setMessage] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/forgot-password/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cin }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage(data.message);
        setToken(data.reset_token);
      } else {
        setMessage(data.error || 'Une erreur est survenue');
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
        <h1 style={{ textAlign: 'center', marginBottom: 8 }}>Mot de passe oublié ?</h1>
        <p style={{ textAlign: 'center', color: '#6b7280', marginBottom: 32 }}>
          Entrez votre CIN pour recevoir un lien de réinitialisation
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">CIN</label>
            <input
              className="form-input"
              type="text"
              placeholder="Ex: 12345678"
              value={cin}
              onChange={(e) => setCin(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Envoi en cours...' : 'Envoyer le lien'}
          </button>
        </form>

        {message && (
          <div style={{ marginTop: 24, padding: 16, background: '#f0fdf4', borderRadius: 12, color: '#166534' }}>
            {message}
            {token && (
              <>
                <br /><br />
                <strong>Token de réinitialisation (démo) :</strong><br />
                <code style={{ wordBreak: 'break-all', fontSize: 13 }}>{token}</code>
                <button
                  onClick={() => navigate('/reset-password')}
                  style={{ marginTop: 12, width: '100%' }}
                  className="btn btn-primary"
                >
                  Aller à la page de réinitialisation
                </button>
              </>
            )}
          </div>
        )}

        <p style={{ textAlign: 'center', marginTop: 24 }}>
          <a href="/login" style={{ color: '#1d4ed8' }}>← Retour à la connexion</a>
        </p>
      </div>
    </div>
  );
}