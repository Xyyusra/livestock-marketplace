// frontend/src/pages/Dashboard.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import api from '../services/api'; 
import '../styles/dashboard.css'; // Import specific dashboard styles

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user || null;
  const [sellerData, setSellerData] = useState({ listings: [], stats: {} });

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.user_type === 'seller') {
      fetchSellerData();
    }
  }, [user, navigate]);

  const fetchSellerData = async () => {
    try {
      const idToUse = user.seller_id || user.user_id;
      const response = await api.get(`/seller/dashboard?seller_id=${idToUse}`);
      setSellerData(response.data);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    }
  };

  // Redirect buyers to their dashboard
  if (user.user_type === 'buyer') {
    return <Navigate to="/buyer-dashboard" state={{ user }} replace />;
  }

  // Redirect if no user or invalid user type
  if (!user || user.user_type === 'visitor') {
    return <Navigate to="/login" replace />;
  }

  const handleDelete = async (animalId) => {
    if (!window.confirm("Are you sure you want to delete this listing?")) return;
    try {
      const idToUse = user.seller_id || user.user_id;
      await api.delete(`/animals/${animalId}?seller_id=${idToUse}`);
      setSellerData(prev => ({
        ...prev,
        listings: prev.listings.filter(a => a.animal_id !== animalId)
      }));
    } catch (err) {
      alert("Failed to delete.");
    }
  };

  const handleLogout = () => { navigate('/login'); };

  if (!user) return null;

  return (
    <div className="container">
      {/* HEADER */}
      <header className="page-header">
        <h1 className="page-title">Seller Dashboard</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ color: 'var(--text-muted)' }}>Welcome, <strong>{user.full_name}</strong></span>
          <button onClick={handleLogout} className="btn btn-outline btn-sm">Logout</button>
        </div>
      </header>

      {/* --- SELLER VIEW --- */}
      {user.user_type === 'seller' && (
        <>
          {/* ACTIONS ROW */}
          <div className="page-header" style={{ justifyContent: 'flex-end', marginBottom: '20px' }}>
              <button
                className="btn btn-primary"
                onClick={() => navigate('/seller/create-listing', { state: { user } })}
              >
                + New Listing
              </button>
          </div>

          {/* METRICS CARDS (Wireframe Style) */}
          <div className="metrics-row">
            <div className="metric-card">
              <div className="metric-title">Total Listings</div>
              {/* Calculated from frontend state */}
              <p className="metric-value">{sellerData.listings.length}</p>
            </div>
            <div className="metric-card">
              <div className="metric-title">Total Sales</div>
              <p className="metric-value">{sellerData.stats.total_sales || 0}</p>
            </div>
            <div className="metric-card">
              <div className="metric-title">Total Revenue</div>
              <p className="metric-value">
                {/* Format currency nicely */}
                {new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(sellerData.stats.total_revenue || 0)}
              </p>
            </div>
          </div>

          {/* ACTIVE LISTINGS SECTION (Wireframe Style List View) */}
          <div className="listings-section">
            <div className="section-header">
              <h2 className="section-title">Active Listings</h2>
              {/* Placeholder link, currently doesn't go anywhere specific */}
              <span className="view-all-link">View All</span>
            </div>

            {sellerData.listings.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No active listings found.</p>
            ) : (
              <div className="listings-list">
                {sellerData.listings.map(animal => (
                  <div key={animal.animal_id} className="listing-item">
                    {/* Image Left */}
                    <div className="listing-image-container">
                      {animal.image_url ? (
                        <img src={`http://127.0.0.1:5000${animal.image_url}`} alt={animal.animal_type} className="listing-image" />
                      ) : (
                        <span className="listing-placeholder">🐄</span>
                      )}
                    </div>

                    {/* Details Middle */}
                    <div className="listing-details">
                      <h3 className="listing-title">{animal.breed} {animal.animal_type}</h3>
                      <p className="listing-meta">Age: {animal.age_months}m • Weight: {animal.weight_kg}kg</p>
                      <p className="listing-price">
                        {new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(animal.price)}
                      </p>
                    </div>

                    {/* Actions Right */}
                    <div className="listing-actions">
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => navigate(`/seller/edit/${animal.animal_id}`, { state: { user, animal } })}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(animal.animal_id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* --- BUYER VIEW --- */}
      {user.user_type === 'buyer' && (
        <div className="card buyer-welcome">
          <h2>Welcome to the Mandi!</h2>
          <p style={{color: 'var(--text-muted)', marginBottom: '20px'}}>Start browsing available livestock.</p>
          <button className="btn btn-primary" onClick={() => navigate('/market', { state: { user } })}>
            Browse Marketplace
          </button>
        </div>
      )}
    </div>
  );
}

export default Dashboard;