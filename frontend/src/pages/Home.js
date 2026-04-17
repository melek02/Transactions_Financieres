import React, { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';

const API = 'http://127.0.0.1:8000/api';

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
  };
}

export default function Home() {
  const [profile, setProfile]   = useState(null);
  const [account, setAccount]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch user profile
        const meRes = await fetch(`${API}/auth/me/`, { headers: authHeaders() });
        if (meRes.status === 401) { setError('Session expired. Please log in again.'); return; }
        const meData = await meRes.json();
        setProfile(meData);

        // Fetch accounts
        const accRes = await fetch(`${API}/accounts/`, { headers: authHeaders() });
        const accData = await accRes.json();
        if (Array.isArray(accData) && accData.length > 0) {
          setAccount(accData[0]);
        }
      } catch {
        setError('Cannot reach the server.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const initials = profile
    ? (profile.email || '?').slice(0, 2).toUpperCase()
    : '?';

  return (
    <div>
      <Navbar />
      <div className="app-body">
        <h1 className="page-heading">Dashboard</h1>
        <p className="page-sub">Welcome back to FinTrack.</p>

        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
            Loading your profile...
          </div>
        )}

        {error && (
          <div style={{ background: '#fee2e2', color: '#dc2626', borderRadius: 12, padding: '16px 20px' }}>
            {error}
          </div>
        )}

        {!loading && !error && profile && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 900 }}>

            {/* Profile Card */}
            <div style={{
              background: '#fff', borderRadius: 16, padding: '28px 32px',
              border: '1px solid #e5e7eb', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
                {/* Avatar */}
                <div style={{
                  width: 60, height: 60, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontSize: 22, fontWeight: 700, flexShrink: 0,
                }}>
                  {initials}
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#111827' }}>
                    My Profile
                  </h2>
                  <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>Account information</p>
                </div>
              </div>

              {[
                { label: 'CIN',          value: profile.cin          },
                { label: 'Email',        value: profile.email        },
                { label: 'Phone Number', value: profile.phone_number },
                { label: 'Member since', value: profile.date_joined
                    ? new Date(profile.date_joined).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
                    : '—'
                },
              ].map(row => (
                <div key={row.label} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 0', borderBottom: '1px solid #f3f4f6',
                }}>
                  <span style={{ fontSize: 13, color: '#6b7280', fontWeight: 500 }}>{row.label}</span>
                  <span style={{ fontSize: 14, color: '#111827', fontWeight: 600 }}>{row.value || '—'}</span>
                </div>
              ))}
            </div>

            {/* Account Card */}
            <div style={{
              background: 'linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%)',
              borderRadius: 16, padding: '28px 32px',
              color: '#fff', boxShadow: '0 4px 20px rgba(29,78,216,0.3)',
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              minHeight: 200,
            }}>
              <div>
                <p style={{ margin: '0 0 8px', fontSize: 13, opacity: 0.8, fontWeight: 500 }}>
                  BANK ACCOUNT
                </p>
                {account ? (
                  <>
                    <p style={{ margin: '0 0 4px', fontSize: 13, opacity: 0.7 }}>RIB</p>
                    <p style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 600, letterSpacing: '0.05em' }}>
                      {account.rib || '—'}
                    </p>
                  </>
                ) : (
                  <p style={{ margin: '0 0 20px', opacity: 0.7, fontSize: 14 }}>
                    No account linked yet.
                  </p>
                )}
              </div>

              {account && (
                <div>
                  <p style={{ margin: '0 0 4px', fontSize: 12, opacity: 0.7 }}>AVAILABLE BALANCE</p>
                  <p style={{ margin: 0, fontSize: 32, fontWeight: 800 }}>
                    {Number(account.balance || 0).toLocaleString('fr-TN', { minimumFractionDigits: 2 })}
                    <span style={{ fontSize: 16, marginLeft: 6, opacity: 0.8 }}>TND</span>
                  </p>
                </div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}