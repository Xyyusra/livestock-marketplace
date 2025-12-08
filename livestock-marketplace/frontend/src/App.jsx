import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import BuyerDashboard from './pages/BuyerDashboard';
import CreateListing from './pages/CreateListing';
import EditListing from './pages/EditListing';
import Marketplace from './pages/Marketplace';
import Checkout from './pages/Checkout';
import Cart from './pages/Cart';
import ReviewPage from './pages/ReviewPage.jsx';
import ProductPage from './pages/ProductPage';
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
          <Route path="/buyer-dashboard" element={<BuyerDashboard />} />
          <Route path="/seller/edit/:id" element={<EditListing />} />
          <Route path="/market" element={<Marketplace />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/review/:orderId" element={<ReviewPage />} />
          <Route path="/animal/:id" element={<ProductPage />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;