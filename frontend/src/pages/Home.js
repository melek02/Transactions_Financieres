import React from 'react';
import Navbar from '../components/Navbar';
 
export default function Home() {
  return (
    <div>
      <Navbar />
      <div className="app-body">
        <h1 className="page-heading">Home</h1>
        <p className="page-sub">Welcome to your dashboard.</p>
      </div>
    </div>
  );
}