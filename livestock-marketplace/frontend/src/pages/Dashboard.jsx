// frontend/src/pages/Dashboard.jsx

import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import api from '../services/api'; 
import '../styles/dashboard.css'; 

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user || null;

  const [sellerData, setSellerData] = useState({ listings: [], stats: {} });
  const [orders, setOrders] = useState([]); 
  const [reviews, setReviews] = useState([]); // Reviews State
  const [loading, setLoading] = useState(true);

  // 1. DATA FETCHING
  const fetchSellerData = useCallback(async () => {
    try {
      const idToUse = user.seller_id || user.user_id;
      
      const dashboardRes = await api.get(`/seller/dashboard?seller_id=${idToUse}`);
      setSellerData(dashboardRes.data);

      const ordersRes = await api.get(`/seller/orders?seller_id=${idToUse}`);
      setOrders(ordersRes.data);

      // Fetch Reviews for the Seller Dashboard
      const reviewsRes = await api.get(`/sellers/${idToUse}/reviews`);
      setReviews(reviewsRes.data);
      
    } catch (error) {
      console.error("Failed to load dashboard data", error);
    } finally {
      setLoading(false);
    }
  }, [user]); 

  // 2. HANDLERS
  const handleStatusUpdate = useCallback(async (orderId, newStatus) => {
    try {
      await api.put(`/order/status/${orderId}`, { status: newStatus });
      setOrders(prev => prev.map(order => 
        order.order_id === orderId ? { ...order, order_status: newStatus } : order
      ));
    } catch (error) {
      alert("Failed to update order status.");
    }
  }, []);

  const handleDelete = useCallback(async (animalId) => {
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
  }, [user]);

  const handleLogout = () => { navigate('/login'); };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.user_type === 'seller') {
      fetchSellerData();
    } else {
      setLoading(false);
    }
  }, [user, navigate, fetchSellerData]); 

  // 3. RENDER
  if (user && user.user_type === 'buyer') {
    return <Navigate to="/buyer-dashboard" state={{ user }} replace />;
  }
  if (!user || user.user_type === 'visitor') {
    return <Navigate to="/login" replace />;
  }
  if (loading && user.user_type === 'seller') return <div className="container">Loading Dashboard...</div>;

  const getStatusColor = (s) => {
    if (s === 'confirmed') return 'blue';
    if (s === 'shipped') return 'orange';
    if (s === 'delivered') return 'green';
    if (s === 'cancelled') return 'red';
    return 'gray'; 
  };

  const renderStars = (rating) => {
    return '★'.repeat(Math.round(rating)) + '☆'.repeat(5 - Math.round(rating));
  };

  return (
    <div className="container">
      <header className="page-header">
        <h1 className="page-title">Seller Dashboard</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ color: 'var(--text-muted)' }}>Welcome, <strong>{user.full_name}</strong></span>
          <button onClick={handleLogout} className="btn btn-outline btn-sm">Logout</button>
        </div>
      </header>

      {user.user_type === 'seller' && (
        <>
          <div className="page-header" style={{ justifyContent: 'flex-end', marginBottom: '20px' }}>
              <button
                className="btn btn-primary"
                onClick={() => navigate('/seller/create-listing', { state: { user } })}
              >
                + New Listing
              </button>
          </div>

          <div className="metrics-row">
            <div className="metric-card">
              <div className="metric-title">Total Listings</div>
              <p className="metric-value">{sellerData.listings.length}</p>
            </div>
            <div className="metric-card">
              <div className="metric-title">Total Orders</div>
              <p className="metric-value">{orders.length}</p>
            </div>
            <div className="metric-card">
              <div className="metric-title">Total Revenue</div>
              <p className="metric-value">
                {new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(sellerData.stats.total_revenue || 0)}
              </p>
            </div>
          </div>

          {/* --- NEW SECTION: CUSTOMER REVIEWS --- */}
          <div className="listings-section" style={{ marginBottom: '40px' }}>
            <h2 className="section-title">Customer Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No reviews yet.</p>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px', marginTop: '15px' }}>
                    {reviews.map(rev => (
                        <div key={rev.review_id} style={{ background: 'white', padding: '15px', borderRadius: '8px', border: '1px solid #eee', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                <strong style={{color: '#2c3e50'}}>{rev.buyer_name}</strong>
                                <span style={{ color: '#ffc107', fontSize: '14px' }}>{renderStars(rev.rating)}</span>
                            </div>
                            <div style={{ fontSize: '12px', color: '#6c757d', marginBottom: '8px', background: '#f8f9fa', padding: '4px 8px', borderRadius: '4px', display: 'inline-block' }}>
                                Sold: {rev.items_bought}
                            </div>
                            <p style={{ margin: 0, color: '#555', fontSize: '14px', lineHeight: '1.4' }}>
                                "{rev.comment}"
                            </p>
                            <small style={{ color: '#999', fontSize: '11px', marginTop: '10px', display: 'block' }}>
                                {new Date(rev.review_date).toLocaleDateString()}
                            </small>
                        </div>
                    ))}
                </div>
            )}
          </div>

          {/* INCOMING ORDERS */}
          <div className="listings-section">
            <h2 className="section-title">Incoming Orders</h2>
            {orders.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No orders received yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                  <thead>
                    <tr style={{ background: '#f8f9fa', textAlign: 'left', borderBottom: '2px solid #ddd' }}>
                      <th style={{ padding: '12px' }}>Order ID</th>
                      <th style={{ padding: '12px' }}>Item Details</th>
                      <th style={{ padding: '12px' }}>Buyer Info</th>
                      <th style={{ padding: '12px' }}>Amount</th>
                      <th style={{ padding: '12px' }}>Status</th>
                      <th style={{ padding: '12px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order.order_id} style={{ borderBottom: '1px solid #eee' }}>
                        <td style={{ padding: '12px' }}>#{order.order_id}</td>
                        <td style={{ padding: '12px' }}>
                          <strong>{order.animal_type}</strong> <br/>
                          <span style={{ fontSize: '0.9em', color: '#666' }}>Breed: {order.breed}</span>
                        </td>
                        <td style={{ padding: '12px' }}>
                          {order.buyer_name}<br/>
                          <small style={{color: '#666'}}>{order.buyer_phone}</small>
                        </td>
                        <td style={{ padding: '12px' }}>
                          {new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(order.total_amount)}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span style={{ 
                              padding: '5px 10px', 
                              borderRadius: '15px', 
                              background: '#eee', 
                              fontSize: '0.85em',
                              color: getStatusColor(order.order_status),
                              fontWeight: 'bold',
                              textTransform: 'capitalize'
                          }}>
                            {order.order_status || 'Pending'}
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {(order.order_status === 'pending' || !order.order_status) && (
                              <>
                                <button className="btn btn-sm btn-primary" style={{ backgroundColor: '#28a745', borderColor: '#28a745' }} onClick={() => handleStatusUpdate(order.order_id, 'confirmed')}>Confirm</button>
                                <button className="btn btn-sm btn-danger-outline" onClick={() => { if(window.confirm('Reject this order?')) handleStatusUpdate(order.order_id, 'cancelled'); }}>Cancel</button>
                              </>
                            )}
                            {order.order_status === 'confirmed' && (
                              <>
                                <button className="btn btn-sm btn-primary" style={{ backgroundColor: '#007bff', borderColor: '#007bff' }} onClick={() => handleStatusUpdate(order.order_id, 'shipped')}>Mark Shipped</button>
                                <button className="btn btn-sm btn-danger-outline" onClick={() => { if(window.confirm('Cancel this confirmed order?')) handleStatusUpdate(order.order_id, 'cancelled'); }}>Cancel</button>
                              </>
                            )}
                            {order.order_status === 'shipped' && <span style={{ fontSize: '0.9em', color: '#666', fontStyle: 'italic' }}>Waiting for Buyer <br/> to Receive</span>}
                            {(order.order_status === 'delivered' || order.order_status === 'cancelled') && <span style={{ color: '#aaa' }}>-</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ACTIVE LISTINGS */}
          <div className="listings-section" style={{ marginTop: '40px' }}>
            <div className="section-header">
              <h2 className="section-title">Active Listings</h2>
            </div>
            {sellerData.listings.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No active listings found.</p>
            ) : (
              <div className="listings-list">
                {sellerData.listings.map(animal => (
                  <div key={animal.animal_id} className="listing-item">
                    <div className="listing-image-container">
                      {animal.image_url ? (
                        <img src={`http://127.0.0.1:5000${animal.image_url}`} alt={animal.animal_type} className="listing-image" />
                      ) : (
                        <span className="listing-placeholder">🐄</span>
                      )}
                    </div>
                    <div className="listing-details">
                      <h3 className="listing-title">{animal.breed} {animal.animal_type}</h3>
                      <p className="listing-meta">Age: {animal.age_months}m • Weight: {animal.weight_kg}kg</p>
                      <p className="listing-price">
                        {new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', maximumFractionDigits: 0 }).format(animal.price)}
                      </p>
                    </div>
                    <div className="listing-actions">
                      <button className="btn btn-outline btn-sm" onClick={() => navigate(`/seller/edit/${animal.animal_id}`, { state: { user, animal } })}>Edit</button>
                      <button className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(animal.animal_id)}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;