import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './ThemeContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import TransactionsHistory from './pages/TransactionsHistory';
import './App.css';
 
function PrivateRoute({ children }) {
  const token = localStorage.getItem('access_token');
  return token ? children : <Navigate to="/login" replace />;
}
 
function PublicRoute({ children }) {
  const token = localStorage.getItem('access_token');
  return !token ? children : <Navigate to="/home" replace />;
}
 
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login"        element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register"     element={<PublicRoute><Register /></PublicRoute>} />
          <Route path="/home"         element={<PrivateRoute><Home /></PrivateRoute>} />
          <Route path="/transactions" element={<PrivateRoute><TransactionsHistory /></PrivateRoute>} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}