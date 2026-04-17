import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';

const API = 'http://127.0.0.1:8000/api';

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
  };
}

export default function Analytics() {
  const [transactions, setTransactions] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      // Profile
      const meRes = await fetch(`${API}/auth/me/`, { headers: authHeaders() });
      if (meRes.ok) setProfile(await meRes.json());

      // Transactions (already filtered per user by backend)
      const txRes = await fetch(`${API}/transactions/`, { headers: authHeaders() });
      const data = await txRes.json();
      setTransactions(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Calculations
  const totalTx = transactions.length;
  const totalCredit = transactions
    .filter(t => t.transaction_type === 'CREDIT')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalDebit = transactions
    .filter(t => t.transaction_type === 'DEBIT' || t.transaction_type === 'TRANSFER')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const netBalance = totalCredit - totalDebit;

  // Par type
  const byType = {
    CREDIT: transactions.filter(t => t.transaction_type === 'CREDIT').length,
    DEBIT: transactions.filter(t => t.transaction_type === 'DEBIT').length,
    TRANSFER: transactions.filter(t => t.transaction_type === 'TRANSFER').length,
  };

  // Daily summary
  const dailyMap = {};
  transactions.forEach(t => {
    const date = new Date(t.transaction_date).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' });
    if (!dailyMap[date]) dailyMap[date] = { credit: 0, debit: 0, count: 0 };
    if (t.transaction_type === 'CREDIT') dailyMap[date].credit += Number(t.amount);
    else dailyMap[date].debit += Number(t.amount);
    dailyMap[date].count++;
  });

  // Monthly summary (for more analytics)
  const monthlyMap = {};
  transactions.forEach(t => {
    const month = new Date(t.transaction_date).toLocaleDateString('fr-TN', { month: 'long', year: 'numeric' });
    if (!monthlyMap[month]) monthlyMap[month] = { credit: 0, debit: 0 };
    if (t.transaction_type === 'CREDIT') monthlyMap[month].credit += Number(t.amount);
    else monthlyMap[month].debit += Number(t.amount);
  });

  if (loading) return <div style={{ padding: '60px', textAlign: 'center' }}>Chargement des statistiques...</div>;

  return (
    <div>
      <Navbar />
      <div className="app-body">
        {/* Header with profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 24, fontWeight: 700,
          }}>
            {profile ? (profile.email || '?').slice(0, 2).toUpperCase() : '?'}
          </div>
          <div>
            <h1 className="page-heading" style={{ margin: 0 }}>Statistiques Analytiques</h1>
            <p style={{ margin: 0, color: '#6b7280' }}>Rapports et analyses financières</p>
          </div>
        </div>

        {/* Global KPIs */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
          <div style={{ background: '#fff', padding: 24, borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>Total Transactions</p>
            <p style={{ margin: 8, fontSize: 32, fontWeight: 700 }}>{totalTx}</p>
          </div>
          <div style={{ background: '#f0fdf4', padding: 24, borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <p style={{ margin: 0, fontSize: 13, color: '#16a34a' }}>Total Crédits</p>
            <p style={{ margin: 8, fontSize: 32, fontWeight: 700, color: '#16a34a' }}>+{totalCredit.toFixed(2)} TND</p>
          </div>
          <div style={{ background: '#fef2f2', padding: 24, borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <p style={{ margin: 0, fontSize: 13, color: '#dc2626' }}>Total Débits</p>
            <p style={{ margin: 8, fontSize: 32, fontWeight: 700, color: '#dc2626' }}>-{totalDebit.toFixed(2)} TND</p>
          </div>
          <div style={{ background: '#fff', padding: 24, borderRadius: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <p style={{ margin: 0, fontSize: 13, color: '#6b7280' }}>Solde Net</p>
            <p style={{ margin: 8, fontSize: 32, fontWeight: 700, color: netBalance >= 0 ? '#16a34a' : '#dc2626' }}>
              {netBalance.toFixed(2)} TND
            </p>
          </div>
        </div>

        {/* Transactions par type */}
        <h2 style={{ marginBottom: 16, fontSize: 18 }}>Transactions par Type</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 32 }}>
          <div style={{ background: '#f0fdf4', padding: 20, borderRadius: 12 }}>
            <p style={{ margin: 0, fontSize: 13, color: '#16a34a' }}>Crédit</p>
            <p style={{ margin: 8, fontSize: 28, fontWeight: 700 }}>{byType.CREDIT}</p>
          </div>
          <div style={{ background: '#fef2f2', padding: 20, borderRadius: 12 }}>
            <p style={{ margin: 0, fontSize: 13, color: '#dc2626' }}>Débit</p>
            <p style={{ margin: 8, fontSize: 28, fontWeight: 700 }}>{byType.DEBIT}</p>
          </div>
          <div style={{ background: '#eff6ff', padding: 20, borderRadius: 12 }}>
            <p style={{ margin: 0, fontSize: 13, color: '#2563eb' }}>Transfert</p>
            <p style={{ margin: 8, fontSize: 28, fontWeight: 700 }}>{byType.TRANSFER}</p>
          </div>
        </div>

        {/* Daily Summary */}
        <h2 style={{ marginBottom: 16, fontSize: 18 }}>Montants Totaux par Jour</h2>
        <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #e5e7eb' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', padding: '12px 20px', background: '#f8fafc', fontWeight: 700, fontSize: 13 }}>
            <span>Date</span>
            <span>Crédit</span>
            <span>Débit</span>
            <span>Net</span>
          </div>
          {Object.entries(dailyMap).map(([date, data]) => (
            <div key={date} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', padding: '14px 20px', borderTop: '1px solid #f1f5f9' }}>
              <span>{date}</span>
              <span style={{ color: '#16a34a' }}>+{data.credit.toFixed(2)}</span>
              <span style={{ color: '#dc2626' }}>-{data.debit.toFixed(2)}</span>
              <span style={{ fontWeight: 600 }}>{(data.credit - data.debit).toFixed(2)} TND</span>
            </div>
          ))}
        </div>

        {/* Monthly Summary */}
        <h2 style={{ margin: '32px 0 16px', fontSize: 18 }}>Montants Totaux par Mois</h2>
        <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #e5e7eb' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '12px 20px', background: '#f8fafc', fontWeight: 700, fontSize: 13 }}>
            <span>Mois</span>
            <span>Crédit</span>
            <span>Débit</span>
          </div>
          {Object.entries(monthlyMap).map(([month, data]) => (
            <div key={month} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', padding: '14px 20px', borderTop: '1px solid #f1f5f9' }}>
              <span>{month}</span>
              <span style={{ color: '#16a34a' }}>+{data.credit.toFixed(2)}</span>
              <span style={{ color: '#dc2626' }}>-{data.debit.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}