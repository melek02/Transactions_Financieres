import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';

const API = 'http://127.0.0.1:8000/api';

function getToken() {
  return localStorage.getItem('access_token');
}

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`,
  };
}

// ── Status badge ────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    VALIDEE:    { label: 'Validated', color: '#16a34a', bg: '#dcfce7' },
    EN_ATTENTE: { label: 'Pending',   color: '#d97706', bg: '#fef3c7' },
    ANNULEE:    { label: 'Cancelled', color: '#dc2626', bg: '#fee2e2' },
  };
  const s = map[status] || { label: status, color: '#6b7280', bg: '#f3f4f6' };
  return (
    <span style={{
      display: 'inline-block',
      padding: '2px 10px',
      borderRadius: 999,
      fontSize: 12,
      fontWeight: 600,
      color: s.color,
      background: s.bg,
    }}>
      {s.label}
    </span>
  );
}

// ── Type badge ───────────────────────────────────────────────
function TypeBadge({ type }) {
  const colors = {
    CREDIT:   { color: '#15803d', symbol: '↑' },
    DEBIT:    { color: '#dc2626', symbol: '↓' },
    TRANSFER: { color: '#2563eb', symbol: '⇄' },
  };
  const c = colors[type] || { color: '#6b7280', symbol: '•' };
  return (
    <span style={{ color: c.color, fontWeight: 700, fontSize: 14 }}>
      {c.symbol} {type}
    </span>
  );
}

// ── Send Transaction Modal ───────────────────────────────────
function SendTransactionModal({ accounts, onClose, onSuccess }) {
  const [form, setForm] = useState({
    account_id:             accounts[0]?.account_id || '',
    destination_account_id: '',
    transaction_type:       'TRANSFER',
    amount:                 '',
    description:            '',
    status:                 'VALIDEE',
  });
  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [alert, setAlert]     = useState(null);

  const validate = () => {
    const e = {};
    if (!form.account_id)             e.account_id = 'Source account is required.';
    if (form.transaction_type === 'TRANSFER' && !form.destination_account_id.trim())
      e.destination_account_id = 'Destination account is required for transfers.';
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0)
      e.amount = 'Enter a valid positive amount.';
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
      const payload = {
        account_id:             form.account_id,
        transaction_type:       form.transaction_type,
        amount:                 form.amount,
        description:            form.description,
        status:                 form.status,
        source_account_id:      form.account_id,
        destination_account_id: form.transaction_type === 'TRANSFER'
                                  ? form.destination_account_id
                                  : form.account_id,
      };
      const res = await fetch(`${API}/transactions/`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        const firstKey = Object.keys(data)[0];
        const msg = Array.isArray(data[firstKey]) ? data[firstKey][0] : data[firstKey];
        setAlert(msg || 'Transaction failed.');
      }
    } catch {
      setAlert('Cannot reach the server.');
    } finally {
      setLoading(false);
    }
  };

  const overlayStyle = {
    position: 'fixed', inset: 0,
    background: 'rgba(0,0,0,0.45)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 1000,
  };
  const modalStyle = {
    background: 'var(--card-bg, #fff)',
    borderRadius: 16,
    padding: '32px 36px',
    width: '100%', maxWidth: 480,
    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  };

  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>New Transaction</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#6b7280' }}>×</button>
        </div>

        {alert && (
          <div style={{ background: '#fee2e2', color: '#dc2626', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 14 }}>
            {alert}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Source Account */}
          <div className="form-group">
            <label className="form-label">Source Account</label>
            <select className="form-input" name="account_id" value={form.account_id} onChange={handleChange}>
              {accounts.map(a => (
                <option key={a.account_id} value={a.account_id}>
                  {a.rib || a.account_id} — {Number(a.balance).toFixed(2)} TND
                </option>
              ))}
            </select>
            {errors.account_id && <p className="form-error">{errors.account_id}</p>}
          </div>

          {/* Transaction Type */}
          <div className="form-group">
            <label className="form-label">Type</label>
            <select className="form-input" name="transaction_type" value={form.transaction_type} onChange={handleChange}>
              <option value="TRANSFER">Transfer</option>
              <option value="CREDIT">Credit</option>
              <option value="DEBIT">Debit</option>
            </select>
          </div>

          {/* Destination (only for TRANSFER) */}
          {form.transaction_type === 'TRANSFER' && (
            <div className="form-group">
              <label className="form-label">Destination Account ID</label>
              <input
                className={`form-input ${errors.destination_account_id ? 'error' : ''}`}
                name="destination_account_id"
                type="text"
                placeholder="UUID of destination account"
                value={form.destination_account_id}
                onChange={handleChange}
              />
              {errors.destination_account_id && <p className="form-error">{errors.destination_account_id}</p>}
            </div>
          )}

          {/* Amount */}
          <div className="form-group">
            <label className="form-label">Amount (TND)</label>
            <input
              className={`form-input ${errors.amount ? 'error' : ''}`}
              name="amount" type="number" min="0.01" step="0.01"
              placeholder="0.00"
              value={form.amount} onChange={handleChange}
            />
            {errors.amount && <p className="form-error">{errors.amount}</p>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">Description <span style={{ color: '#9ca3af' }}>(optional)</span></label>
            <input
              className="form-input"
              name="description" type="text"
              placeholder="e.g. March salary"
              value={form.description} onChange={handleChange}
            />
          </div>

          {/* Status */}
          <div className="form-group" style={{ marginBottom: 24 }}>
            <label className="form-label">Status</label>
            <select className="form-input" name="status" value={form.status} onChange={handleChange}>
              <option value="VALIDEE">Validated</option>
              <option value="EN_ATTENTE">Pending</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="button" onClick={onClose} style={{
              flex: 1, padding: '12px 0', borderRadius: 10, border: '1px solid #e5e7eb',
              background: 'transparent', cursor: 'pointer', fontWeight: 600, fontSize: 15,
            }}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={loading} style={{ flex: 2 }}>
              {loading && <span className="btn-loader" />}
              {loading ? 'Sending...' : 'Send Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────
export default function TransactionsHistory() {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts]         = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);
  const [showModal, setShowModal]       = useState(false);
  const [filter, setFilter]             = useState('ALL');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [txRes, accRes] = await Promise.all([
        fetch(`${API}/transactions/`, { headers: authHeaders() }),
        fetch(`${API}/accounts/`,     { headers: authHeaders() }),
      ]);
      if (txRes.status === 401 || accRes.status === 401) {
        setError('Session expired. Please log in again.');
        return;
      }
      const txData  = await txRes.json();
      const accData = await accRes.json();
      setTransactions(Array.isArray(txData)  ? txData  : []);
      setAccounts(Array.isArray(accData) ? accData : []);
    } catch {
      setError('Cannot reach the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filtered = filter === 'ALL'
    ? transactions
    : transactions.filter(t => t.transaction_type === filter);

  const totalCredit = transactions
    .filter(t => t.transaction_type === 'CREDIT')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalDebit = transactions
    .filter(t => t.transaction_type === 'DEBIT' || t.transaction_type === 'TRANSFER')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <div>
      <Navbar />
      <div className="app-body">

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 className="page-heading" style={{ marginBottom: 4 }}>Transactions</h1>
            <p className="page-sub" style={{ margin: 0 }}>Your full transaction history.</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
            disabled={accounts.length === 0}
            style={{ marginTop: 4 }}
          >
            + New Transaction
          </button>
        </div>

        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
          {[
            { label: 'Total Transactions', value: transactions.length, color: '#2563eb', bg: '#eff6ff' },
            { label: 'Total Credits',      value: `+${totalCredit.toFixed(2)} TND`, color: '#16a34a', bg: '#f0fdf4' },
            { label: 'Total Debits',       value: `-${totalDebit.toFixed(2)} TND`,  color: '#dc2626', bg: '#fef2f2' },
          ].map(card => (
            <div key={card.label} style={{
              background: card.bg, borderRadius: 14, padding: '20px 24px',
              border: `1px solid ${card.color}22`,
            }}>
              <p style={{ margin: '0 0 6px', fontSize: 13, color: '#6b7280', fontWeight: 500 }}>{card.label}</p>
              <p style={{ margin: 0, fontSize: 22, fontWeight: 700, color: card.color }}>{card.value}</p>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {['ALL', 'CREDIT', 'DEBIT', 'TRANSFER'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '7px 18px', borderRadius: 999, border: 'none', cursor: 'pointer',
                fontWeight: 600, fontSize: 13,
                background: filter === f ? '#1d4ed8' : '#f1f5f9',
                color:      filter === f ? '#fff'    : '#475569',
                transition: 'all 0.15s',
              }}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
            Loading transactions...
          </div>
        )}

        {error && (
          <div style={{
            background: '#fee2e2', color: '#dc2626', borderRadius: 12,
            padding: '16px 20px', marginBottom: 20,
          }}>
            {error}
          </div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#9ca3af' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>💳</div>
            <p style={{ margin: 0, fontWeight: 500 }}>No transactions found.</p>
            <p style={{ margin: '6px 0 0', fontSize: 14 }}>
              {accounts.length === 0
                ? 'Create an account first to send transactions.'
                : 'Click "New Transaction" to get started.'}
            </p>
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #e5e7eb' }}>
            {/* Table header */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 130px 120px 110px',
              padding: '12px 20px',
              background: '#f8fafc',
              borderBottom: '1px solid #e5e7eb',
              fontSize: 12, fontWeight: 700, color: '#6b7280', letterSpacing: '0.05em',
              textTransform: 'uppercase',
            }}>
              <span>Type</span>
              <span>Description</span>
              <span>Amount</span>
              <span>Date</span>
              <span>Status</span>
            </div>

            {/* Rows */}
            {filtered.map((tx, i) => (
              <div
                key={tx.transaction_id || i}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 130px 120px 110px',
                  padding: '14px 20px',
                  borderBottom: i < filtered.length - 1 ? '1px solid #f1f5f9' : 'none',
                  background: i % 2 === 0 ? '#fff' : '#fafafa',
                  alignItems: 'center',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
                onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? '#fff' : '#fafafa'}
              >
                <span><TypeBadge type={tx.transaction_type} /></span>
                <span style={{ color: '#374151', fontSize: 14 }}>
                  {tx.description || <em style={{ color: '#9ca3af' }}>No description</em>}
                </span>
                <span style={{
                  fontWeight: 700, fontSize: 15,
                  color: tx.transaction_type === 'CREDIT' ? '#16a34a' : '#dc2626',
                }}>
                  {tx.transaction_type === 'CREDIT' ? '+' : '-'}{Number(tx.amount).toFixed(2)} TND
                </span>
                <span style={{ color: '#6b7280', fontSize: 13 }}>
                  {tx.transaction_date
                    ? new Date(tx.transaction_date).toLocaleDateString('fr-TN', { day: '2-digit', month: 'short', year: 'numeric' })
                    : '—'}
                </span>
                <span><StatusBadge status={tx.status} /></span>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Modal */}
      {showModal && accounts.length > 0 && (
        <SendTransactionModal
          accounts={accounts}
          onClose={() => setShowModal(false)}
          onSuccess={fetchAll}
        />
      )}
    </div>
  );
}