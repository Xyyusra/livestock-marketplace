// frontend/src/pages/Login.jsx

import React, { useState } from 'react';
import api from '../services/api'; 

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // 'buyer' or 'seller' - important for the backend logic
  const [userType, setUserType] = useState('buyer'); 
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      // POST data to the Flask API endpoint /api/login
      const response = await api.post('/login', { 
        email, 
        password, 
        user_type: userType 
      });
      
      // If successful (HTTP 200)
      const userData = response.data.user;
      setSuccess(`Login Successful! Welcome, ${userData.full_name} (${userData.user_type}).`);
      
      // In a real app, you would store the authentication token/user data here
      console.log('Logged in user:', userData);

    } catch (err) {
      // Handle errors from the backend (e.g., HTTP 401 Unauthorized)
      const errorMessage = err.response?.data?.detail || "Could not connect to the backend server.";
      setError(`Login Failed: ${errorMessage}`);
    }
  };

  return (
    <div className="login-container">
      <h2>Mandi System Login 🛒</h2>
      <form onSubmit={handleSubmit} className="login-form">
        
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="e.g., test.buyer@email.com"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="password123"
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="userType">Login as:</label>
          <select 
            id="userType" 
            value={userType} 
            onChange={(e) => setUserType(e.target.value)}
          >
            <option value="buyer">Buyer</option>
            <option value="seller">Seller</option>
          </select>
        </div>

        <button type="submit" className="btn-login">Log In</button>
      </form>
      
      {error && <p className="error-message">❌ {error}</p>}
      {success && <p className="success-message">✅ {success}</p>}
      
      <p className="note">
        **Action Required:** Ensure your Flask backend is running and the SQLite DB has seed data!
      </p>
    </div>
  );
}

export default Login;