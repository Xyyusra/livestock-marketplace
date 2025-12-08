// frontend/src/pages/EditListing.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import api from '../services/api';

const initialFormState = {
    category: 'cow', animal_type: '', breed: '', age_months: '', weight_kg: '', 
    price: '', description: '', health_status: 'healthy', is_available: 1
};

function EditListing() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams(); 
  const { user } = location.state || {}; 

  const [animalData, setAnimalData] = useState(null);
  const [formData, setFormData] = useState(initialFormState);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login', { replace: true }); return; }

    const fetchAnimal = async () => {
        try {
            const response = await api.get(`/animals/${id}`);
            const fetchedAnimal = response.data;
            setAnimalData(fetchedAnimal);
            setFormData(fetchedAnimal); // Pre-fill form
            setLoading(false);
        } catch (err) {
            setError("Could not load animal details.");
            setLoading(false);
        }
    };
    fetchAnimal();
  }, [id, user, navigate]);

  if (loading) return <div className="container" style={{textAlign: 'center', marginTop: '50px'}}>Loading...</div>;
  if (error) return <div className="container alert alert-danger" style={{marginTop: '50px'}}>{error}</div>;
  
  // Security check
  if (animalData && (animalData.seller_id !== (user.seller_id || user.user_id))) {
      return <div className="container alert alert-danger" style={{marginTop: '50px'}}>Unauthorized access.</div>;
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/animals/${id}`, {
        ...formData,
        seller_id: user.seller_id || user.user_id,
        is_available: parseInt(formData.is_available)
      });
      alert("Listing Updated Successfully!");
      navigate('/dashboard', { state: { user } }); 
    } catch (err) {
      alert("Update failed. Check server logs.");
    }
  };

  return (
    <div className="container" style={{ maxWidth: '800px' }}>
      <div className="card">
        
        {/* Header */}
        <div className="page-header">
            <h2 className="page-title">Edit Listing: {animalData?.animal_type}</h2>
            <button onClick={() => navigate('/dashboard', { state: { user } })} className="btn btn-outline btn-sm">
                Cancel
            </button>
        </div>

        <form onSubmit={handleSubmit}>
          
          {/* Row 1: Category & Status */}
          <div className="form-row">
            <div className="form-col">
                <label className="form-label">Category</label>
                <select name="category" className="form-control" value={formData.category} onChange={handleChange}>
                    <option value="cow">Cow</option>
                    <option value="buffalo">Buffalo</option>
                    <option value="goat">Goat</option>
                    <option value="sheep">Sheep</option>
                    <option value="camel">Camel</option>
                    <option value="other">Other</option>
                </select>
            </div>
            <div className="form-col">
                <label className="form-label">Availability Status</label>
                <select 
                    name="is_available" 
                    className="form-control" 
                    value={formData.is_available} 
                    onChange={handleChange}
                    style={{ fontWeight: 'bold', color: formData.is_available === 1 ? 'var(--primary-color)' : 'var(--danger-color)' }}
                >
                    <option value="1">✅ Available</option>
                    <option value="0">❌ Sold / Hidden</option>
                </select>
            </div>
          </div>

          {/* Row 2: Type & Breed */}
          <div className="form-row">
            <div className="form-col">
                <label className="form-label">Animal Type</label>
                <input name="animal_type" className="form-control" value={formData.animal_type} onChange={handleChange} />
            </div>
            <div className="form-col">
                <label className="form-label">Breed</label>
                <input name="breed" className="form-control" value={formData.breed} onChange={handleChange} />
            </div>
          </div>

          {/* Row 3: Stats & Price */}
          <div className="form-row">
             <div className="form-col">
                <label className="form-label">Age (Months)</label>
                <input name="age_months" type="number" className="form-control" value={formData.age_months} onChange={handleChange} />
             </div>
             <div className="form-col">
                <label className="form-label">Weight (Kg)</label>
                <input name="weight_kg" type="number" step="0.01" className="form-control" value={formData.weight_kg} onChange={handleChange} />
             </div>
             <div className="form-col">
                <label className="form-label">Price (Rs)</label>
                <input name="price" type="number" className="form-control" value={formData.price} onChange={handleChange} />
             </div>
          </div>

          {/* Row 4: Health */}
          <div className="form-group">
             <label className="form-label">Health Status</label>
             <select name="health_status" className="form-control" value={formData.health_status} onChange={handleChange}>
                <option value="healthy">Healthy</option>
                <option value="sick">Sick / Injured</option>
                <option value="pregnant">Pregnant</option>
                <option value="vaccinated">Vaccinated</option>
             </select>
          </div>
          
          {/* Description */}
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea name="description" className="form-control" rows="4" value={formData.description} onChange={handleChange}></textarea>
          </div>

          <div style={{ textAlign: 'right', marginTop: '30px' }}>
             <button type="button" onClick={() => navigate('/dashboard', { state: { user } })} className="btn btn-outline" style={{marginRight: '10px'}}>
                Cancel
             </button>
             <button type="submit" className="btn btn-primary">
                Save Changes
             </button>
          </div>

        </form>
      </div>
    </div>
  );
}

export default EditListing;