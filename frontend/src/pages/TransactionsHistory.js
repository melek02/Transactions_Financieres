import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';

const API = 'http://127.0.0.1:8000/api';

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
  };
}

// ── Badges ────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    VALIDEE:    { label: 'Validated', color: '#16a34a', bg: '#dcfce7' },
    EN_ATTENTE: { label: 'Pending',   color: '#d97706', bg: '#fef3c7' },
    ANNULEE:    { label: 'Cancelled', color: '#dc2626', bg: '#fee2e2' },
  };
  const s = map[status] || { label: status, color: '#6b7280', bg: '#f3f4f6' };
  return (
    <span style={{
      display: 'inline-block', padding: '2px 10px', borderRadius: 999,
      fontSize: 12, fontWeight: 600, color: s.color, background: s.bg,
    }}>
      {s.label}
    </span>
  );
}

function TypeBadge({ type }) {
  const map = {
    CREDIT:   { color: '#15803d', symbol: '↑' },
    DEBIT:    { color: '#dc2626', symbol: '↓' },
    TRANSFER: { color: '#2563eb', symbol: '⇄' },
  };
  const c = map[type] || { color: '#6b7280', symbol: '•' };
  return (
    <span style={{ color: c.color, fontWeight: 700, fontSize: 14 }}>
      {c.symbol} {type}
    </span>
  );
}

// ── Send Transaction Modal ────────────────────────────────────
function SendTransactionModal({ myAccount, onClose, onSuccess }) {
  const [form, setForm] = useState({
    transaction_type: 'TRANSFER',
    destination_phone: '',
    amount: '',
    description: '',
    status: 'VALIDEE',
  });

  // Live phone lookup state
  const [phoneLookup, setPhoneLookup] = useState({
    loading: false, found: null, error: null,
  });

  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);
  const [alert, setAlert]     = useState(null);

  // Debounced phone lookup
  useEffect(() => {
    if (form.transaction_type !== 'TRANSFER') return;
    const phone = form.destination_phone.trim();
    if (!phone) {
      setPhoneLookup({ loading: false, found: null, error: null });
      return;
    }
    setPhoneLookup({ loading: true, found: null, error: null });
    const timer = setTimeout(async () => {
      try {
        const res  = await fetch(
          `${API}/accounts/find-by-phone/?phone_number=${encodeURIComponent(phone)}`,
          { headers: authHeaders() }
        );
        const data = await res.json();
        if (res.ok) {
          // Don't allow transferring to yourself
          if (data.account_id === myAccount.account_id) {
            setPhoneLookup({ loading: false, found: null, error: "You can't transfer to your own account." });
          } else {
            setPhoneLookup({ loading: false, found: data, error: null });
            setErrors(e => ({ ...e, destination_phone: '' }));
          }
        } else {
          setPhoneLookup({ loading: false, found: null, error: data.error || 'No account found.' });
        }
      } catch {
        setPhoneLookup({ loading: false, found: null, error: 'Cannot reach server.' });
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [form.destination_phone, form.transaction_type, myAccount.account_id]);

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setErrors(err => ({ ...err, [e.target.name]: '' }));
    setAlert(null);
    if (e.target.name === 'transaction_type') {
      setPhoneLookup({ loading: false, found: null, error: null });
    }
  };

  const validate = () => {
    const e = {};
    const amount = Number(form.amount);

    if (!form.amount || isNaN(amount) || amount <= 0)
      e.amount = 'Enter a valid positive amount.';
    else if (amount > Number(myAccount.balance || 0))
      e.amount = `Insufficient balance. Available: ${Number(myAccount.balance).toFixed(2)} TND`;

    if (form.transaction_type === 'TRANSFER') {
      if (!form.destination_phone.trim())
        e.destination_phone = 'Recipient phone number is required.';
      else if (phoneLookup.error)
        e.destination_phone = phoneLookup.error;
      else if (!phoneLookup.found)
        e.destination_phone = 'Please wait for account verification.';
    }
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      const destinationId = form.transaction_type === 'TRANSFER'
        ? phoneLookup.found.account_id
        : myAccount.account_id;

      const payload = {
        account_id:             myAccount.account_id,
        source_account_id:      myAccount.account_id,
        destination_account_id: destinationId,
        transaction_type:       form.transaction_type,
        amount:                 form.amount,
        description:            form.description,
        status:                 form.status,
      };

      const res  = await fetch(`${API}/transactions/`, {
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

  const balance = Number(myAccount.balance || 0);
  const enteredAmount = Number(form.amount || 0);
  const afterTransfer = balance - enteredAmount;

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#fff', borderRadius: 16, padding: '32px 36px',
          width: '100%', maxWidth: 460, boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          maxHeight: '92vh', overflowY: 'auto',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Title */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>New Transaction</h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: '#9ca3af', lineHeight: 1 }}
          >
            ×
          </button>
        </div>

        {/* Source account info (read-only) */}
        <div style={{
          background: '#eff6ff', borderRadius: 10, padding: '12px 16px',
          marginBottom: 20, border: '1px solid #bfdbfe',
        }}>
          <p style={{ margin: '0 0 2px', fontSize: 12, color: '#3b82f6', fontWeight: 600 }}>FROM YOUR ACCOUNT</p>
          <p style={{ margin: '0 0 2px', fontSize: 14, color: '#1e40af', fontWeight: 700 }}>
            RIB: {myAccount.rib || myAccount.account_id}
          </p>
          <p style={{ margin: 0, fontSize: 13, color: '#1e40af' }}>
            Balance: <strong>{balance.toFixed(2)} TND</strong>
          </p>
        </div>

        {alert && (
          <div style={{
            background: '#fee2e2', color: '#dc2626', borderRadius: 8,
            padding: '10px 14px', marginBottom: 16, fontSize: 14,
          }}>
            {alert}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>

          {/* Type */}
          <div className="form-group">
            <label className="form-label">Transaction Type</label>
            <select className="form-input" name="transaction_type" value={form.transaction_type} onChange={handleChange}>
              <option value="TRANSFER">Transfer to someone</option>
              <option value="CREDIT">Credit (deposit)</option>
              <option value="DEBIT">Debit (withdrawal)</option>
            </select>
          </div>

          {/* Destination phone — only for TRANSFER */}
          {form.transaction_type === 'TRANSFER' && (
            <div className="form-group">
              <label className="form-label">Recipient Phone Number</label>
              <input
                className={`form-input ${errors.destination_phone ? 'error' : ''}`}
                name="destination_phone"
                type="tel"
                placeholder="e.g. 22334455"
                value={form.destination_phone}
                onChange={handleChange}
                autoComplete="off"
              />
              {/* Live feedback */}
              {form.destination_phone.trim() && (
                <div style={{ marginTop: 6, fontSize: 13 }}>
                  {phoneLookup.loading && (
                    <span style={{ color: '#6b7280' }}>🔍 Searching account...</span>
                  )}
                  {!phoneLookup.loading && phoneLookup.found && (
                    <span style={{ color: '#16a34a', fontWeight: 600 }}>
                      ✓ Recipient account found
                    </span>
                  )}
                  {!phoneLookup.loading && phoneLookup.error && (
                    <span style={{ color: '#dc2626' }}>✗ {phoneLookup.error}</span>
                  )}
                </div>
              )}
              {errors.destination_phone && (
                <p className="form-error">{errors.destination_phone}</p>
              )}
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
            {/* Balance preview */}
            {form.amount > 0 && !isNaN(enteredAmount) && (
              <p style={{
                margin: '6px 0 0', fontSize: 12,
                color: afterTransfer < 0 ? '#dc2626' : '#6b7280',
              }}>
                Balance after: <strong>{afterTransfer.toFixed(2)} TND</strong>
                {afterTransfer < 0 && ' — Insufficient funds'}
              </p>
            )}
            {errors.amount && <p className="form-error">{errors.amount}</p>}
          </div>

          {/* Description */}
          <div className="form-group">
            <label className="form-label">
              Description <span style={{ color: '#9ca3af', fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              className="form-input"
              name="description" type="text"
              placeholder="e.g. March rent, Birthday gift..."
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
            <button
              type="button" onClick={onClose}
              style={{
                flex: 1, padding: '12px 0', borderRadius: 10,
                border: '1px solid #e5e7eb', background: 'transparent',
                cursor: 'pointer', fontWeight: 600, fontSize: 15, color: '#374151',
              }}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              type="submit"
              disabled={loading || (form.transaction_type === 'TRANSFER' && phoneLookup.loading)}
              style={{ flex: 2 }}
            >
              {loading && <span className="btn-loader" />}
              {loading ? 'Processing...' : 'Confirm Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main TransactionsHistory Page ─────────────────────────────
export default function TransactionsHistory() {
  const [transactions, setTransactions] = useState([]);
  const [myAccount, setMyAccount]       = useState(null);
  const [profile, setProfile]           = useState(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);
  const [showModal, setShowModal]       = useState(false);
  const [filter, setFilter]             = useState('ALL');

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const meRes = await fetch(`${API}/auth/me/`, { headers: authHeaders() });
      if (meRes.ok) {
        const meData = await meRes.json();
        setProfile(meData);
      }

      const accRes = await fetch(`${API}/accounts/`, { headers: authHeaders() });
      const accData = await accRes.json();
      const account = Array.isArray(accData) && accData.length > 0 ? accData[0] : null;
      setMyAccount(account);

      const txRes = await fetch(`${API}/transactions/`, { headers: authHeaders() });
      const txData = await txRes.json();
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch {
      setError('Cannot reach the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleValidate = async (transactionId) => {
    if (!window.confirm('Validate this transaction?')) return;
    try {
      const res = await fetch(`${API}/transactions/${transactionId}/`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status: 'VALIDEE' }),
      });
      if (res.ok) fetchAll();
    } catch (e) {
      alert('Error validating transaction');
    }
  };

  const filtered = filter === 'ALL'
    ? transactions
    : transactions.filter(t => t.transaction_type === filter);

  const totalCredit = transactions
    .filter(t => t.transaction_type === 'CREDIT')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalDebit = transactions
    .filter(t => t.transaction_type === 'DEBIT' || t.transaction_type === 'TRANSFER')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const initials = profile ? (profile.email || '?').slice(0, 2).toUpperCase() : '?';

  return (
    <div>
      <Navbar />

      <div className="app-body">
        {/* PROFILE HEADER */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 24, fontWeight: 700,
          }}>
            {initials}
          </div>
          <div>
            <h1 className="page-heading" style={{ margin: 0 }}>My Transactions</h1>
            <p style={{ margin: 0, color: '#6b7280' }}>
              {profile ? `CIN: ${profile.cin} • Email: ${profile.email} • Phone: ${profile.phone_number}` : 'Loading profile...'}
            </p>
          </div>
        </div>

        {/* NEW TRANSACTION ICON BUTTON (Floating + Icon) */}
        <button
          onClick={() => setShowModal(true)}
          disabled={!myAccount}
          style={{
            position: 'fixed',
            top: '230px',
            right: '50px',
            width: '50px',
            height: '50px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #1d4ed8, #3b82f6)',
            color: '#fff',
            border: 'none',
            boxShadow: '0 10px 25px rgba(29, 78, 216, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '32px',
            cursor: 'pointer',
            zIndex: 1000,
            transition: 'all 0.2s',
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
          title={!myAccount ? 'No bank account linked' : 'New Transaction'}
        >
          +
        </button>

        {/* Summary Cards */}
        {myAccount && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
            {[
              { label: 'My Transactions', value: transactions.length, color: '#2563eb', bg: '#eff6ff' },
              { label: 'Total Credits', value: `+${totalCredit.toFixed(2)} TND`, color: '#16a34a', bg: '#f0fdf4' },
              { label: 'Total Debits', value: `-${totalDebit.toFixed(2)} TND`, color: '#dc2626', bg: '#fef2f2' },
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
        )}

        {/* Filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {['ALL', 'CREDIT', 'DEBIT', 'TRANSFER'].map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '7px 18px', borderRadius: 999, border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: 13,
              background: filter === f ? '#1d4ed8' : '#f1f5f9',
              color: filter === f ? '#fff' : '#475569',
            }}>
              {f}
            </button>
          ))}
        </div>

        {/* Table with Validation Column */}
        {!loading && !error && filtered.length > 0 && (
          <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid #e5e7eb' }}>
            <div style={{
              display: 'grid', gridTemplateColumns: '1fr 1.5fr 140px 120px 110px 100px',
              padding: '12px 20px', background: '#f8fafc',
              borderBottom: '1px solid #e5e7eb',
              fontSize: 12, fontWeight: 700, color: '#6b7280',
              textTransform: 'uppercase',
            }}>
              <span>Type</span>
              <span>Description</span>
              <span>Amount</span>
              <span>Date</span>
              <span>Status</span>
              <span>Actions</span>
            </div>

            {filtered.map((tx, i) => (
              <div
                key={tx.transaction_id || i}
                style={{
                  display: 'grid', gridTemplateColumns: '1fr 1.5fr 140px 120px 110px 100px',
                  padding: '14px 20px',
                  borderBottom: i < filtered.length - 1 ? '1px solid #f1f5f9' : 'none',
                  background: i % 2 === 0 ? '#fff' : '#fafafa',
                }}
              >
                <span><TypeBadge type={tx.transaction_type} /></span>
                <span style={{ color: '#374151', fontSize: 14 }}>
                  {tx.description || <em style={{ color: '#9ca3af' }}>No description</em>}
                </span>
                <span style={{
                  fontWeight: 700, fontSize: 15,
                  color: tx.transaction_type === 'CREDIT' ? '#16a34a' : '#dc2626',
                }}>
                  {tx.transaction_type === 'CREDIT' ? '+' : '-'}
                  {Number(tx.amount).toFixed(2)} TND
                </span>
                <span style={{ color: '#6b7280', fontSize: 13 }}>
                  {tx.transaction_date
                    ? new Date(tx.transaction_date).toLocaleDateString('fr-TN', {
                        day: '2-digit', month: 'short', year: 'numeric',
                      })
                    : '—'}
                </span>
                <span><StatusBadge status={tx.status} /></span>
                <span>
                  {tx.status === 'EN_ATTENTE' && (
                    <button
                      onClick={() => handleValidate(tx.transaction_id)}
                      style={{
                        background: '#16a34a', color: '#fff', border: 'none',
                        padding: '6px 14px', borderRadius: 8, fontSize: 13,
                        cursor: 'pointer', fontWeight: 600,
                      }}
                    >
                      Validate
                    </button>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* States */}
        {loading && <div style={{ textAlign: 'center', padding: '80px 0', color: '#9ca3af' }}>Loading your transactions...</div>}
        {error && <div style={{ background: '#fee2e2', color: '#dc2626', borderRadius: 12, padding: '16px 20px' }}>{error}</div>}
        {!loading && !error && filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 0', color: '#9ca3af' }}>
            <div style={{ fontSize: 60, marginBottom: 12 }}>💳</div>
            <p>No transactions yet</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && myAccount && (
        <SendTransactionModal
          myAccount={myAccount}
          onClose={() => setShowModal(false)}
          onSuccess={fetchAll}
        />
      )}
    </div>
  );
}