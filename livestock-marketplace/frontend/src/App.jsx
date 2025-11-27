import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import CreateListing from './pages/CreateListing';
import EditListing from './pages/EditListing'; // <--- 1. IMPORT THISimport Marketplace from './pages/Marketplace';
import './styles/main.css';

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
          
          {/* 2. MAKE SURE THIS LINE EXISTS: */}
          <Route path="/seller/edit/:id" element={<EditListing />} />
          
        </Routes>
      </div>
    </Router>
  );
}

export default App;