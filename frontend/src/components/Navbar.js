import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../ThemeContext';
 
const API = 'http://127.0.0.1:8000/api';
 
export default function Navbar() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { theme, toggle } = useTheme();
 
  const user = (() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  })();
 
  const handleLogout = async () => {
    const refresh = localStorage.getItem('refresh_token');
    const access  = localStorage.getItem('access_token');
    try {
      await fetch(`${API}/auth/logout/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${access}` },
        body: JSON.stringify({ refresh }),
      });
    } catch {}
    localStorage.clear();
    navigate('/login');
  };
 
  const isActive = (path) => location.pathname === path ? 'app-nav-link active' : 'app-nav-link';
 
  return (
    <nav className="app-nav">
      <Link to="/home" className="app-nav-logo">
        <div className="app-nav-logo-mark">F</div>
        FinTrack
      </Link>
 
      <div className="app-nav-links">
        <Link to="/home"         className={isActive('/home')}>Home</Link>
        <Link to="/transactions" className={isActive('/transactions')}>Transactions</Link>
        <Link to="/analytics"    className={isActive('/analytics')}>Analytics</Link>
      </div>
 
      <div className="app-nav-right">
        <span className="app-nav-user">
          <strong>{user?.username}</strong>
        </span>
        <button className="btn-theme" onClick={toggle}>
          {theme === 'light' ? '☽' : '○'}
        </button>
        <button className="btn-logout" onClick={handleLogout}>
          Sign out
        </button>
      </div>
    </nav>
  );
}