import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api'; 

function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    try {
      const response = await api.post('/login', { 
        email, 
        password
      });
      
      const userData = response.data.user;
      
      //Route based on user type
      if (userData.user_type === 'buyer') {
        navigate('/buyer-dashboard', { state: { user: userData } });
      } else if (userData.user_type === 'seller') {
        navigate('/dashboard', { state: { user: userData } });
      } else {
        // Fallback for any other user types
        navigate('/dashboard', { state: { user: userData } });
      }
      
      // // Navigate to Dashboard on success
      // navigate('/dashboard', { state: { user: userData } });

    } catch (err) {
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
            placeholder="Enter your password"
          />
        </div>

        <button type="submit" className="btn-login">Log In</button>
      </form>
      
      {error && <p className="error-message">❌ {error}</p>}
      
      <p className="note" style={{ textAlign: 'center', marginTop: '15px' }}>
        Don't have an account? <Link to="/signup">Create Account</Link>
      </p>
    </div>
  );
}

export default Login;