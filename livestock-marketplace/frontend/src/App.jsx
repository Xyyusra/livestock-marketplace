import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import './styles/main.css';
import CreateListing from './pages/CreateListing';
import EditListing from './pages/EditListing';
import Marketplace from './pages/Marketplace';
import Checkout from './pages/Checkout';

function App() {
  return (   
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/seller/create-listing" element={<CreateListing />} />
          <Route path="/buyer-dashboard" element={<BuyerDashboard />} />
          <Route path="/seller/edit/:id" element={<EditListing />} />
          <Route path="/market" element={<Marketplace />} />
          <Route path="/checkout" element={<Checkout />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;