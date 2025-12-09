// frontend/src/pages/Dashboard.jsx

import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import api from '../services/api'; 
import '../styles/dashboard.css'; 

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user || null;

  const [sellerData, setSellerData] = useState({ 
    listings: [], 
    stats: {
      total_orders: 0,
      total_revenue: 0,
      pending_orders: 0,
      active_listings: 0,
      average_rating: 0,
      total_reviews: 0
    },
    revenue_history: []
  });
  const [orders, setOrders] = useState([]); 
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // DATA FETCHING with better error handling
  // DATA FETCHING (Corrected to calculate stats on Frontend)
  const fetchSellerData = useCallback(async () => {
    try {
      setError(null);
      const idToUse = user?.seller_id || user?.user_id;
      
      if (!idToUse) throw new Error('No seller ID found');

      // 1. Fetch Listings & Basic Dashboard Data
      const dashboardRes = await api.get(`/seller/dashboard?seller_id=${idToUse}`);
      const listings = dashboardRes.data.listings || [];
      
      // 2. Fetch Orders
      const ordersRes = await api.get(`/seller/orders?seller_id=${idToUse}`);
      const fetchedOrders = Array.isArray(ordersRes.data) ? ordersRes.data : [];
      setOrders(fetchedOrders);

      // 3. Fetch Reviews
      const reviewsRes = await api.get(`/sellers/${idToUse}/reviews`);
      const fetchedReviews = Array.isArray(reviewsRes.data) ? reviewsRes.data : [];
      setReviews(fetchedReviews);

      // --- 4. CALCULATE STATS MANUALLY (The Fix) ---
      
      // Count items in the arrays
      const activeListingsCount = listings.length;
      const totalOrdersCount = fetchedOrders.length;
      const pendingOrdersCount = fetchedOrders.filter(o => o.order_status === 'pending').length;
      
      // Sum revenue from valid orders only
      const calculatedRevenue = fetchedOrders
        .filter(o => ['confirmed', 'shipped', 'delivered'].includes(o.order_status))
        .reduce((sum, o) => sum + (o.total_amount || 0), 0);

      // Calculate Average Rating
      const totalRating = fetchedReviews.reduce((sum, r) => sum + (r.rating || 0), 0);
      const avgRating = fetchedReviews.length > 0 ? (totalRating / fetchedReviews.length) : 0;

      // Update State with Calculated Values
      setSellerData({
        listings: listings,
        stats: {
          total_orders: totalOrdersCount,
          total_revenue: calculatedRevenue,
          pending_orders: pendingOrdersCount,
          active_listings: activeListingsCount,
          average_rating: avgRating,
          total_reviews: fetchedReviews.length
        },
        revenue_history: dashboardRes.data.revenue_history || []
      });
      
      setLoading(false);
    } catch (error) {
      console.error("Failed to load dashboard data", error);
      setError("Failed to load dashboard data");
      setLoading(false);
    }
  }, [user]);

  // HANDLERS
  const handleStatusUpdate = useCallback(async (orderId, newStatus) => {
    try {
      await api.put(`/order/status/${orderId}`, { status: newStatus });
      setOrders(prev => prev.map(order => 
        order.order_id === orderId ? { ...order, order_status: newStatus } : order
      ));
      
      if (newStatus === 'cancelled') {
        alert('✅ Order cancelled. Animals automatically relisted!');
      }
    } catch (error) {
      console.error('Status update error:', error);
      alert("Failed to update order status.");
    }
  }, []);

  const handleDelete = useCallback(async (animalId) => {
    if (!window.confirm("Are you sure you want to delete this listing?")) return;
    try {
      const idToUse = user?.seller_id || user?.user_id;
      await api.delete(`/animals/${animalId}?seller_id=${idToUse}`);
      setSellerData(prev => ({
        ...prev,
        listings: prev.listings.filter(a => a.animal_id !== animalId)
      }));
    } catch (err) {
      console.error('Delete error:', err);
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

  // RENDER HELPERS
  if (user && user.user_type === 'buyer') {
    return <Navigate to="/buyer-dashboard" state={{ user }} replace />;
  }
  if (!user || user.user_type === 'visitor') {
    return <Navigate to="/login" replace />;
  }

  if (loading && user.user_type === 'seller') {
    return (
      <div className="container" style={{ padding: '40px', textAlign: 'center' }}>
        <p>Loading Dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container" style={{ padding: '40px' }}>
        <div style={{ background: '#f8d7da', color: '#721c24', padding: '20px', borderRadius: '8px' }}>
          <h3>Error Loading Dashboard</h3>
          <p>{error}</p>
          <button onClick={fetchSellerData} className="btn btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  const getStatusColor = (s) => {
    if (s === 'confirmed') return 'blue';
    if (s === 'shipped') return 'orange';
    if (s === 'delivered') return 'green';
    if (s === 'cancelled') return 'red';
    return 'gray'; 
  };

  const renderStars = (rating) => {
    const numRating = Number(rating) || 0;
    return '★'.repeat(Math.round(numRating)) + '☆'.repeat(5 - Math.round(numRating));
  };

  const formatCurrency = (amount) => {
    const numAmount = Number(amount) || 0;
    return new Intl.NumberFormat('en-PK', { 
      style: 'currency', 
      currency: 'PKR', 
      maximumFractionDigits: 0 
    }).format(numAmount);
  };

  const renderAnalytics = () => (
    <div className="listings-section">
      <h2 className="section-title">Revenue Analytics</h2>
      
      <div style={{ 
        background: 'white', 
        padding: '20px', 
        borderRadius: '8px', 
        marginBottom: '20px',
        border: '1px solid #eee'
      }}>
        <h3 style={{ marginBottom: '15px', color: '#2c3e50' }}>Monthly Revenue (Last 6 Months)</h3>
        {sellerData.revenue_history && sellerData.revenue_history.length > 0 ? (
          <div>
            {sellerData.revenue_history.map((item, index) => {
              const maxRevenue = Math.max(...sellerData.revenue_history.map(h => Number(h.revenue) || 0));
              const percentage = maxRevenue > 0 ? ((Number(item.revenue) || 0) / maxRevenue) * 100 : 0;
              
              return (
                <div key={item.month || index} style={{ marginBottom: '15px' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    marginBottom: '5px',
                    fontSize: '14px'
                  }}>
                    <span style={{ fontWeight: '600', color: '#666' }}>{item.month}</span>
                    <span style={{ color: '#28a745', fontWeight: '700' }}>
                      {formatCurrency(item.revenue)}
                    </span>
                  </div>
                  <div style={{ 
                    background: '#e9ecef', 
                    height: '25px', 
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}>
                    <div style={{ 
                      background: 'linear-gradient(90deg, #28a745, #20c997)',
                      height: '100%',
                      width: `${percentage}%`,
                      transition: 'width 0.3s ease',
                      display: 'flex',
                      alignItems: 'center',
                      paddingLeft: '10px',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      {item.orders_count} orders
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p style={{ color: '#999', fontStyle: 'italic', textAlign: 'center', padding: '40px' }}>
            No revenue data available yet. Start selling to see analytics!
          </p>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '8px', border: '1px solid #eee' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Average Order Value</h4>
          <p style={{ fontSize: '28px', fontWeight: '700', margin: 0, color: '#2c3e50' }}>
            {sellerData.stats.total_orders > 0 
              ? formatCurrency(sellerData.stats.total_revenue / sellerData.stats.total_orders)
              : formatCurrency(0)
            }
          </p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '8px', border: '1px solid #eee' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>Customer Rating</h4>
          <p style={{ fontSize: '28px', fontWeight: '700', margin: 0, color: '#ffc107' }}>
            {Number(sellerData.stats.average_rating || 0).toFixed(1)} ⭐
          </p>
          <small style={{ color: '#999' }}>({sellerData.stats.total_reviews} reviews)</small>
        </div>
      </div>
    </div>
  );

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

          {/* Enhanced Metrics Row */}
          <div className="metrics-row">
            <div className="metric-card">
              <div className="metric-title">Active Listings</div>
              <p className="metric-value">{sellerData.stats.active_listings || 0}</p>
              <small style={{ color: '#999', fontSize: '12px' }}>
                Total: {sellerData.listings.length}
              </small>
            </div>
            <div className="metric-card">
              <div className="metric-title">Total Orders</div>
              <p className="metric-value">{sellerData.stats.total_orders || 0}</p>
              <small style={{ color: '#999', fontSize: '12px' }}>
                Pending: {sellerData.stats.pending_orders || 0}
              </small>
            </div>
            <div className="metric-card">
              <div className="metric-title">Total Revenue</div>
              <p className="metric-value">{formatCurrency(sellerData.stats.total_revenue)}</p>
              
            </div>
            <div className="metric-card">
              <div className="metric-title">Customer Rating</div>
              <p className="metric-value">{Number(sellerData.stats.average_rating || 0).toFixed(1)} ⭐</p>
              <small style={{ color: '#999', fontSize: '12px' }}>
                {sellerData.stats.total_reviews} reviews
              </small>
            </div>
          </div>

          {/* Tab Navigation */}
          <div style={{ 
            marginBottom: '30px', 
            borderBottom: '2px solid #e9ecef',
            display: 'flex',
            gap: '20px'
          }}>
            {['overview', 'orders', 'reviews', 'listings', 'analytics'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '12px 24px',
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === tab ? '3px solid #28a745' : '3px solid transparent',
                  color: activeTab === tab ? '#28a745' : '#6c757d',
                  fontWeight: activeTab === tab ? '600' : '400',
                  cursor: 'pointer',
                  fontSize: '15px',
                  transition: 'all 0.2s',
                  textTransform: 'capitalize'
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          {activeTab === 'overview' && (
            <div className="listings-section">
              <h2 className="section-title">Quick Overview</h2>
              <div style={{ background: 'white', padding: '20px', borderRadius: '8px', border: '1px solid #eee' }}>
                <p style={{ color: '#666', marginBottom: '15px' }}>
                  Your marketplace performance summary:
                </p>
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  <li style={{ padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                    - Active listings: <strong>{sellerData.stats.active_listings}</strong> 
                  </li>
                  <li style={{ padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                    - Orders to confirm: <strong>{sellerData.stats.pending_orders}</strong> 
                  </li>
                  <li style={{ padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                    - Total revenue: <strong>{formatCurrency(sellerData.stats.total_revenue)}</strong>
                  </li>
                  <li style={{ padding: '10px 0' }}>
                    - Customer satisfaction: <strong>{Number(sellerData.stats.average_rating || 0).toFixed(1)}/5.0</strong> ({sellerData.stats.total_reviews} reviews)
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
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
                          <td style={{ padding: '12px' }}>{formatCurrency(order.total_amount)}</td>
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
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
                              {order.order_status === 'shipped' && <span style={{ fontSize: '0.9em', color: '#666', fontStyle: 'italic' }}>Waiting for Buyer to Receive</span>}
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
          )}

          {activeTab === 'reviews' && (
            <div className="listings-section">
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
          )}

          {activeTab === 'listings' && (
            <div className="listings-section">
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
                        <p className="listing-price">{formatCurrency(animal.price)}</p>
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
          )}

          {activeTab === 'analytics' && renderAnalytics()}
        </>
      )}
    </div>
  );
}

export default Dashboard;