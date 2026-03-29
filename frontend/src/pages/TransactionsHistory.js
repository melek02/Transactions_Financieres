import React from 'react';
import Navbar from '../components/Navbar';
 
export default function TransactionsHistory() {
  return (
    <div>
      <Navbar />
      <div className="app-body">
        <h1 className="page-heading">Transactions</h1>
        <p className="page-sub">Your transaction history.</p>
      </div>
    </div>
  );
}
 