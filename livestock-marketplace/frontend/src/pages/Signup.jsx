import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    full_name: '', email: '', password: '', phone_number: '', address: '', cnic: '', user_type: 'buyer'
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/register', formData);
      alert('Account created! Please log in.');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.detail || 'Signup failed');
    }
  };

  return (
    <div className="login-container">
      <h2>Create Account</h2>
      <form onSubmit={handleSubmit} className="login-form">
        
        <div className="form-group">
          <label>I am a:</label>
          <select name="user_type" value={formData.user_type} onChange={handleChange}>
            <option value="buyer">Buyer (I want to buy)</option>
            <option value="seller">Seller (I want to sell)</option>
          </select>
        </div>

        <div className="form-group">
          <input name="full_name" placeholder="Full Name" onChange={handleChange} required />
        </div>
        <div className="form-group">
          <input name="email" type="email" placeholder="Email" onChange={handleChange} required />
        </div>
        <div className="form-group">
          <input name="password" type="password" placeholder="Password" onChange={handleChange} required />
        </div>
        <div className="form-group">
          <input name="phone_number" placeholder="Phone Number" onChange={handleChange} required />
        </div>
        <div className="form-group">
          <input name="address" placeholder="Address" onChange={handleChange} required />
        </div>

        {/* Only show CNIC if Seller */}
        {formData.user_type === 'seller' && (
          <div className="form-group">
            <input name="cnic" placeholder="CNIC (e.g., 42101...)" onChange={handleChange} required />
          </div>
        )}

        <button type="submit" className="btn-login">Register</button>
      </form>
      {error && <p className="error-message">{error}</p>}
      <p className="note" style={{textAlign: 'center'}}>
        Already have an account? <Link to="/login">Login here</Link>
      </p>
    </div>
  );
}

export default Signup;