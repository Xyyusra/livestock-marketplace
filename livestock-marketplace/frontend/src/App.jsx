import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import './styles/main.css';
import CreateListing from './pages/CreateListing';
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
        </Routes>
      </div>
    </Router>
  );
}


export default App;