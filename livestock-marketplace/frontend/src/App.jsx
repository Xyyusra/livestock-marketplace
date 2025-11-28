import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import './styles/main.css';
import CreateListing from './pages/CreateListing';
import EditListing from './pages/EditListing'; // <--- 1. IMPORT THISimport Marketplace from './pages/Marketplace';
import './styles/main.css';
import Marketplace from './pages/Marketplace';
function App() {
  return (   
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/seller/create-listing" element={<CreateListing />} /> {/* <--- New Route */}
          <Route path="/buyer-dashboard" element={<BuyerDashboard />} />
          <Route path="/seller/create-listing" element={<CreateListing />} />
          <Route path="/seller/edit/:id" element={<EditListing />} />
          <Route path="/market" element={<Marketplace />} /> {/* <--- Make sure this is here */}
        </Routes>
      </div>
    </Router>
  );
}


export default App;