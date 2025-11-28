// frontend/src/pages/Login.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userType, setUserType] = useState('seller'); // Default to seller
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const response = await api.post('/login', { email, password, user_type: userType });
      const userData = response.data.user;
      
      //Route based on user type
      if (userData.user_type === 'buyer') {
        navigate('/buyer-dashboard', { state: { user: userData } });
      } else if (userData.user_type === 'seller') {
        navigate('/dashboard', { state: { user: userData } });
      } else {
        navigate('/market', { state: { user: userData } });
      }
     
      // // Navigate to Dashboard on success
      // navigate('/dashboard', { state: { user: userData } });

    } catch (err) {
      setError(err.response?.data?.detail || 'Login Failed. Please check your credentials.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="card" style={{ width: '100%', maxWidth: '450px' }}>
        <div style={{ textAlign: 'center', marginBottom: '25px' }}>
            <h2 style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>Mandi System</h2>
            <p style={{ color: 'var(--text-muted)' }}>Login to continue</p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Login as:</label>
            <select
              className="form-control"
              value={userType}
              onChange={(e) => setUserType(e.target.value)}
            >
              <option value="seller">Seller</option>
              <option value="buyer">Buyer</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            Log In
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem' }}>
          Don't have an account?{' '}
          <Link to="/signup" style={{ color: 'var(--primary-color)', fontWeight: '500' }}>
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Login;