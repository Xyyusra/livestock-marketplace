// frontend/src/pages/Signup.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

function Signup() {
  const navigate = useNavigate();
  const [userType, setUserType] = useState('buyer'); // Default toggle state
  const [formData, setFormData] = useState({
    full_name: '', email: '', password: '', confirm_password: '', 
    phone_number: '', address: '', cnic: ''
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirm_password) {
      setError("Passwords do not match!");
      return;
    }

    try {
      // Send the correct data based on user type
      const payload = { ...formData, user_type: userType };
      await api.post('/register', payload);
      alert('Account created! Please log in.');
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.detail || 'Signup failed');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '700px' }}>
      <div className="card">
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h2 className="page-title">{userType === 'seller' ? 'Seller Registration' : 'Buyer Registration'}</h2>
            <p style={{color: 'var(--text-muted)'}}>Create your account to start trading</p>
            
            {/* Toggle Buttons for User Type */}
            <div style={{ marginTop: '15px' }}>
                <button 
                    type="button" 
                    onClick={() => setUserType('buyer')}
                    className={`btn ${userType === 'buyer' ? 'btn-primary' : 'btn-outline'}`}
                    style={{marginRight: '10px'}}
                >
                    I am a Buyer
                </button>
                <button 
                    type="button" 
                    onClick={() => setUserType('seller')}
                    className={`btn ${userType === 'seller' ? 'btn-primary' : 'btn-outline'}`}
                >
                    I am a Seller
                </button>
            </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          {/* Row 1: Name & Phone */}
          <div className="form-row">
            <div className="form-col">
              <label className="form-label">Full Name *</label>
              <input name="full_name" className="form-control" onChange={handleChange} required />
            </div>
            <div className="form-col">
              <label className="form-label">Phone Number *</label>
              <input name="phone_number" className="form-control" onChange={handleChange} required />
            </div>
          </div>

          {/* Row 2: Email & CNIC (Seller Only) */}
          <div className="form-row">
            <div className="form-col">
              <label className="form-label">Email Address *</label>
              <input name="email" type="email" className="form-control" onChange={handleChange} required />
            </div>
            {userType === 'seller' && (
                <div className="form-col">
                <label className="form-label">CNIC Number *</label>
                <input name="cnic" className="form-control" placeholder="42101-..." onChange={handleChange} required />
                </div>
            )}
          </div>

          {/* Row 3: Address */}
          <div className="form-group">
            <label className="form-label">{userType === 'seller' ? 'Farm Location *' : 'Delivery Address *'}</label>
            <input name="address" className="form-control" onChange={handleChange} required />
          </div>

          {/* Row 4: Passwords */}
          <div className="form-row">
            <div className="form-col">
              <label className="form-label">Password *</label>
              <input name="password" type="password" className="form-control" onChange={handleChange} required />
            </div>
            <div className="form-col">
              <label className="form-label">Confirm Password *</label>
              <input name="confirm_password" type="password" className="form-control" onChange={handleChange} required />
            </div>
          </div>

          {/* Terms Checkbox */}
          <div className="form-group" style={{display: 'flex', alignItems: 'center', gap: '10px'}}>
            <input type="checkbox" id="terms" required style={{width: 'auto'}} />
            <label htmlFor="terms" style={{margin: 0, fontWeight: 'normal'}}>I agree to the Terms and Conditions</label>
          </div>

          <button type="submit" className="btn btn-primary" style={{width: '100%'}}>Register</button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          Already have an account? <Link to="/login" style={{color: 'var(--primary-color)'}}>Login here</Link>
        </div>
      </div>
    </div>
  );
}

export default Signup;