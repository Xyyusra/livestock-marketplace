import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

function CreateListing() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user; 

  // 1. Define ALL fields from your Database Schema
  const [formData, setFormData] = useState({
    category: 'cow', 
    animal_type: '', 
    breed: '', 
    age_months: '', 
    weight_kg: '', 
    price: '', 
    description: '', 
    health_status: 'healthy' // Default value
  });
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // 2. Redirect if not allowed
  useEffect(() => {
    if (!user || user.user_type !== 'seller') {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  if (!user || user.user_type !== 'seller') return null;

  // 3. Handle Text Inputs
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 4. Handle File Input
  const handleFileChange = (e) => {
    setImageFile(e.target.files[0]);
  };

  // 5. Submit Form
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    // Create FormData for file upload
    const data = new FormData();
    data.append('seller_id', user.seller_id || user.user_id);
    data.append('image', imageFile); 
    
    // Append all text fields
    Object.keys(formData).forEach(key => {
        data.append(key, formData[key]);
    });

    try {
      const response = await api.post('/animals', data, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setSuccess(`Listing successfully created! ID: ${response.data.animal_id}`);
      // Reset form (Optional)
      // setFormData({ ...formData, animal_type: '', price: '' }); 
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed.");
    }
  };

  return (
    <div className="login-container" style={{maxWidth: '700px'}}>
      <h2>+ Create New Animal Listing</h2>
      <button onClick={() => navigate('/dashboard', { state: { user } })} style={{marginBottom: '15px', cursor: 'pointer'}}>
        ← Back to Dashboard
      </button>
      
      <form onSubmit={handleSubmit} encType="multipart/form-data">
        
        {/* ROW 1: Category & Type */}
        <div className="form-group">
          <div style={{flex: 1}}>
            <label>Category *</label>
            <select name="category" value={formData.category} onChange={handleChange}>
              <option value="cow">Cow</option>
              <option value="buffalo">Buffalo</option>
              <option value="goat">Goat</option>
              <option value="sheep">Sheep</option>
              <option value="camel">Camel</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div style={{flex: 1}}>
            <label>Animal Type *</label>
            <input name="animal_type" placeholder="e.g. Bull, Heifer, Ram" onChange={handleChange} required />
          </div>
        </div>

        {/* ROW 2: Breed & Health */}
        <div className="form-group">
          <div style={{flex: 1}}>
            <label>Breed</label>
            <input name="breed" placeholder="e.g. Sahiwal, Cholistani" onChange={handleChange} />
          </div>
          <div style={{flex: 1}}>
            <label>Health Status</label>
            <select name="health_status" value={formData.health_status} onChange={handleChange}>
              <option value="healthy">Healthy</option>
              <option value="sick">Sick / Injured</option>
              <option value="pregnant">Pregnant</option>
              <option value="vaccinated">Vaccinated</option>
            </select>
          </div>
        </div>

        {/* ROW 3: Age & Weight */}
        <div className="form-group">
          <div style={{flex: 1}}>
            <label>Age (Months) *</label>
            <input name="age_months" type="number" placeholder="e.g. 12" onChange={handleChange} required />
          </div>
          <div style={{flex: 1}}>
            <label>Weight (Kg) *</label>
            <input name="weight_kg" type="number" step="0.01" placeholder="e.g. 450.5" onChange={handleChange} required />
          </div>
        </div>
        
        {/* ROW 4: Price & Photo */}
        <div className="form-group">
           <div style={{flex: 1}}>
            <label>Price (Rs) *</label>
            <input name="price" type="number" placeholder="e.g. 150000" onChange={handleChange} required />
          </div>
           <div style={{flex: 1}}>
            <label>Upload Photo</label>
            <input type="file" accept="image/*" onChange={handleFileChange} style={{padding: '5px'}} />
          </div>
        </div>
        
        {/* ROW 5: Description */}
        <div className="form-group">
          <label>Description / Additional Details</label>
          <textarea 
            name="description" 
            placeholder="Describe the animal's diet, origin, or specific features..." 
            onChange={handleChange} 
            rows="3"
            required
          ></textarea>
        </div>

        <button type="submit" className="btn-login" style={{marginTop: '10px'}}>Submit Listing</button>
      </form>

      {error && <p className="error-message">❌ {error}</p>}
      {success && <p className="success-message">✅ {success}</p>}
    </div>
  );
}

export default CreateListing;