// frontend/src/pages/CreateListing.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

function CreateListing() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user;

  const [formData, setFormData] = useState({
    category: '', animal_type: '', breed: '', age_months: '', weight_kg: '',
    price: '', description: '', health_status: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    if (!user || user.user_type !== 'seller') {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  if (!user || user.user_type !== 'seller') return null;

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFileChange = (e) => setImageFile(e.target.files[0]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null); setSuccess(null);
    const data = new FormData();
    data.append('seller_id', user.seller_id || user.user_id);
    if (imageFile) data.append('image', imageFile);
    Object.keys(formData).forEach(key => data.append(key, formData[key]));

    try {
      await api.post('/animals', data, { headers: { "Content-Type": "multipart/form-data" } });
      setSuccess(`Listing created successfully!`);
      setTimeout(() => navigate('/dashboard', { state: { user } }), 1500);
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed. Please check all fields.");
    }
  };

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <div className="card">
        <div className="page-header">
            <h2 className="page-title">Create New Listing</h2>
            <button onClick={() => navigate('/dashboard', { state: { user } })} className="btn btn-outline btn-sm">Running Action...</button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit} encType="multipart/form-data">
          <div className="form-row">
            <div className="form-col">
              <label className="form-label">Category *</label>
              <select name="category" className="form-control" value={formData.category} onChange={handleChange} required>
                <option value="">Select Category</option>
                <option value="cow">Cow</option>
                <option value="buffalo">Buffalo</option>
                <option value="goat">Goat</option>
                <option value="sheep">Sheep</option>
                <option value="camel">Camel</option>
              </select>
            </div>
            <div className="form-col">
               <label className="form-label">Animal Type *</label>
               <input name="animal_type" className="form-control" placeholder="e.g. Bull, Heifer" onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
             <div className="form-col">
                <label className="form-label">Breed</label>
                <input name="breed" className="form-control" placeholder="e.g. Sahiwal" onChange={handleChange} />
             </div>
             <div className="form-col">
                <label className="form-label">Health Status</label>
                <select name="health_status" className="form-control" value={formData.health_status} onChange={handleChange}>
                  <option value="">Select Status</option>
                  <option value="healthy">Healthy</option>
                  <option value="sick">Sick / Injured</option>
                  <option value="vaccinated">Vaccinated</option>
                </select>
             </div>
          </div>

          <div className="form-row">
            <div className="form-col">
              <label className="form-label">Age (Months) *</label>
              <input name="age_months" type="number" className="form-control" placeholder="e.g. 12" onChange={handleChange} required />
            </div>
            <div className="form-col">
              <label className="form-label">Weight (Kg) *</label>
              <input name="weight_kg" type="number" step="0.01" className="form-control" placeholder="e.g. 450" onChange={handleChange} required />
            </div>
            <div className="form-col">
              <label className="form-label">Price (Rs) *</label>
              <input name="price" type="number" className="form-control" placeholder="e.g. 150000" onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea name="description" className="form-control" rows="3" onChange={handleChange} required></textarea>
          </div>

          <div className="form-group">
             <label className="form-label">Upload Image</label>
             {/* New Drag & Drop Style UI */}
             <div className="image-upload-area">
                 <label htmlFor="imageInput" className="image-upload-label">
                     <div style={{fontSize: '2rem', marginBottom: '10px'}}>📷</div>
                     <div>{imageFile ? `Selected: ${imageFile.name}` : "Click to upload animal image"}</div>
                 </label>
                 <input id="imageInput" type="file" accept="image/*" onChange={handleFileChange} />
             </div>
          </div>

          <div style={{textAlign: 'right', marginTop: '30px'}}>
              <button type="button" onClick={() => navigate('/dashboard', { state: { user } })} className="btn btn-outline" style={{marginRight: '10px'}}>Cancel</button>
              <button type="submit" className="btn btn-primary">Create Listing</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateListing;