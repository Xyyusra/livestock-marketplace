// frontend/src/pages/BuyerDashboard.jsx

import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';
 
function BuyerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const user = location.state?.user || { full_name: 'Guest', user_type: 'visitor' };
  
  const [buyerData, setBuyerData] = useState({
    orders: [],
    stats: {
      total_orders: 0,
      active_chats: 0,
      pending_orders: 0,
      total_spent: 0
    },
    recommendations: []
  });
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAllOrdersModal, setShowAllOrdersModal] = useState(false);

  useEffect(() => {
    const fetchBuyerData = async () => {
      try {
        const buyerId = user.buyer_id || user.user_id;
        
        console.log("Fetching for Buyer ID:", buyerId);
        
        const response = await api.get(`/buyer/dashboard?buyer_id=${buyerId}`);
        setBuyerData(response.data);
        setLoading(false);
      } catch (error) {
        console.error("Failed to load buyer dashboard data", error);
        setError("Failed to load dashboard data");
        setLoading(false);
      }
    };

    if (user.user_type === 'buyer') {
      fetchBuyerData();
    } else {
      navigate('/login', { replace: true });
    }
  }, [user.user_type, user.buyer_id, user.user_id, navigate]);

  const handleLogout = () => {
    navigate('/login');
  };

  const getStatusStyle = (status) => {
    const styles = {
      delivered: { bg: '#d4edda', color: '#155724', text: 'Delivered' },
      confirmed: { bg: '#d4edda', color: '#155724', text: 'Confirmed' },
      pending: { bg: '#fff3cd', color: '#856404', text: 'Pending' },
      shipped: { bg: '#d1ecf1', color: '#0c5460', text: 'Shipped' },
      cancelled: { bg: '#f8d7da', color: '#721c24', text: 'Cancelled' }
    };
    return styles[status] || styles.pending;
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#f8f9fa',
      padding: '30px',
      maxWidth: '1400px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '30px'
      }}>
        <h1 style={{ 
          fontSize: '28px', 
          fontWeight: '600',
          color: '#2c3e50',
          margin: 0
        }}>
          Buyer Dashboard
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ color: '#6c757d', fontSize: '15px' }}>
            Welcome, <strong>{user.full_name}</strong>
          </span>
          <button 
            onClick={handleLogout} 
             style={{ 
              padding: '8px 16px', 
              background: 'white',
              color: '#6c757d', 
              border: '1px solid #dee2e6', 
              borderRadius: '4px', 
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '400'
            }}
          >
            Logout
          </button>
        </div>
      </div>

      {/* Quick Action Button */}
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'flex-end' }}>
        <button 
          onClick={() => navigate('/market', { state: { user } })}
          style={{ 
            padding: '10px 24px', 
            background: '#28a745', 
            color: 'white', 
            border: 'none', 
            borderRadius: '6px', 
            fontSize: '15px', 
            fontWeight: '500',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}
        >
          + Browse Marketplace
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: '20px', 
        marginBottom: '30px' 
      }}>
        <div style={{ 
          background: 'white', 
          padding: '20px', 
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <h4 style={{ 
            margin: '0 0 10px 0', 
            color: '#666',
            fontSize: '14px',
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Total Orders
          </h4>
          <p style={{ 
            fontSize: '28px', 
            fontWeight: '700', 
            margin: 0, 
            color: '#2c3e50' 
          }}>
            {buyerData.stats.total_orders}
          </p>
        </div>
        
        <div style={{ 
          background: 'white', 
          padding: '20px', 
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <h4 style={{ 
            margin: '0 0 15px 0', 
            color: '#666',
            fontSize: '14px',
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Active Chats
          </h4>
          <p style={{ 
            fontSize: '28px', 
            fontWeight: '700', 
            margin: 0, 
            color: '#2c3e50' 
          }}>
            {buyerData.stats.active_chats}
          </p>
        </div>
        
        <div style={{ 
          background: 'white', 
          padding: '20px', 
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <h4 style={{ 
            margin: '0 0 10px 0', 
            color: '#666',
            fontSize: '14px',
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Pending Orders
          </h4>
          <p style={{ 
            fontSize: '28px', 
            fontWeight: '700', 
            margin: 0, 
            color: '#2c3e50' 
          }}>
            {buyerData.stats.pending_orders}
          </p>
        </div>
        
        <div style={{ 
          background: 'white', 
          padding: '20px', 
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <h4 style={{ 
            margin: '0 0 10px 0', 
            color: '#666',
            fontSize: '14px',
            fontWeight: '500',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Total Spent
          </h4>
          <p style={{ 
            fontSize: '28px', 
            fontWeight: '700', 
            margin: 0, 
            color: '#2c3e50' 
          }}>
            Rs {buyerData.stats.total_spent.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div style={{ 
        background: 'white', 
        borderRadius: '8px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        marginBottom: '30px'
      }}>
        <div style={{ 
          padding: '25px 30px',
          borderBottom: '1px solid #e9ecef',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h3 style={{ 
            margin: 0,
            fontSize: '20px',
            fontWeight: '600',
            color: '#2c3e50'
          }}>
            Recent Orders
          </h3>
          <button
            onClick={() => setShowAllOrdersModal(true)}
            style={{
              background: 'none',
              border: 'none',
              color: '#28a745',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            View All
          </button>
        </div>
        
        <div style={{ padding: '30px' }}>
          {buyerData.orders.length === 0 ? (
            <p style={{ 
              textAlign: 'center', 
              color: '#999', 
              padding: '30px',
              margin: 0
            }}>
              No orders yet. Start shopping!
            </p>
          ) : (
            <div>
              {buyerData.orders.slice(0, 5).map(order => {
                const statusStyle = getStatusStyle(order.order_status);
                return (
                  <div 
                    key={order.order_id} 
                    style={{ 
                      borderBottom: '1px solid #f0f0f0',
                      padding: '20px 0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ marginBottom: '8px' }}>
                        <strong style={{ fontSize: '16px', color: '#2c3e50' }}>
                          {order.animal_type}
                        </strong>
                        <span style={{ color: '#999', marginLeft: '10px', fontSize: '14px' }}>
                          {order.breed}
                        </span>
                      </div>
                      <div style={{ fontSize: '14px', color: '#666' }}>
                        Order #{order.order_id} • Seller: {order.seller_name}
                      </div>
                    </div>
                    
                    <div style={{ 
                      fontSize: '18px', 
                      fontWeight: '600',
                      color: '#2c3e50',
                      marginRight: '30px'
                    }}>
                      Rs {order.total_amount.toLocaleString()}
                    </div>
                    
                    <span style={{ 
                      background: statusStyle.bg, 
                      color: statusStyle.color, 
                      padding: '6px 16px', 
                      borderRadius: '20px', 
                      fontSize: '13px', 
                      fontWeight: '500',
                      minWidth: '100px',
                      textAlign: 'center'
                    }}>
                      {statusStyle.text}
                    </span>
                    
                    <div style={{ marginLeft: '20px' }}>
                      {order.order_status === 'delivered' ? (
                        <button 
                          onClick={() => navigate(`/review/${order.order_id}`, { state: { user, order } })}
                          style={{ 
                            padding: '8px 20px', 
                            background: 'white',
                            color: '#666',
                            border: '1px solid #ddd', 
                            borderRadius: '6px', 
                            cursor: 'pointer', 
                            fontSize: '14px' 
                          }}
                        >
                          Review
                        </button>
                      ) : (
                        <span style={{ 
                          color: '#ff9800', 
                          fontWeight: '500',
                          fontSize: '14px'
                        }}>
                          Processing...
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recommendations Section */}
      <div style={{ 
        background: 'white', 
        borderRadius: '8px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <div style={{ 
          padding: '25px 30px',
          borderBottom: '1px solid #e9ecef',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h3 style={{ 
            margin: 0,
            fontSize: '20px',
            fontWeight: '600',
            color: '#2c3e50'
          }}>
            Recommended For You
          </h3>
        </div>
        
        <div style={{ padding: '30px' }}>
          {buyerData.recommendations.length === 0 ? (
            <p style={{ 
              textAlign: 'center', 
              color: '#999',
              margin: 0,
              padding: '40px'
            }}>
              No recommendations available yet.
            </p>
          ) : (
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(4, 1fr)', 
              gap: '25px' 
            }}>
              {buyerData.recommendations.map(animal => (
                <div 
                  key={animal.animal_id} 
                  style={{ 
                    background: '#fafafa',
                    border: '1px solid #e9ecef', 
                    borderRadius: '8px', 
                    overflow: 'hidden', 
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s'
                  }}
                  onClick={() => navigate(`/animal/${animal.animal_id}`, { state: { user } })}
                  onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)'}
                  onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
                >
                  <div style={{ 
                    width: '100%', 
                    height: '180px', 
                    background: '#e9ecef', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center' 
                  }}>
                    {animal.image_url ? (
                      <img 
                        src={`http://127.0.0.1:5000${animal.image_url}`} 
                        alt={animal.animal_type} 
                        style={{ 
                          width: '100%', 
                          height: '100%', 
                          objectFit: 'cover' 
                        }} 
                      />
                    ) : (
                      <span style={{ fontSize: '60px' }}>🐄</span>
                    )}
                  </div>
                  <div style={{ padding: '20px' }}>
                    <h4 style={{ 
                      margin: '0 0 8px 0',
                      fontSize: '16px',
                      fontWeight: '600',
                      color: '#2c3e50'
                    }}>
                      {animal.animal_type}
                    </h4>
                    <p style={{ 
                      color: '#666', 
                      fontSize: '14px', 
                      margin: '0 0 12px 0' 
                    }}>
                      Age: {animal.age_months}m • {animal.weight_kg}kg
                    </p>
                    <p style={{ 
                      color: '#28a745', 
                      fontWeight: '700', 
                      fontSize: '18px', 
                      margin: 0 
                    }}>
                      Rs {animal.price.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* All Orders Modal */}
      {showAllOrdersModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
            maxWidth: '800px',
            width: '100%',
            maxHeight: '80vh',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '25px 30px',
              borderBottom: '1px solid #e9ecef',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h2 style={{
                margin: 0,
                fontSize: '22px',
                fontWeight: '600',
                color: '#2c3e50'
              }}>
                All Orders ({buyerData.orders.length})
              </h2>
              <button
                onClick={() => setShowAllOrdersModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '28px',
                  cursor: 'pointer',
                  color: '#999',
                  padding: '0',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div style={{
              overflowY: 'auto',
              flex: 1,
              padding: '30px'
            }}>
              {buyerData.orders.length === 0 ? (
                <p style={{
                  textAlign: 'center',
                  color: '#999',
                  padding: '40px 20px',
                  margin: 0
                }}>
                  No orders yet.
                </p>
              ) : (
                <div>
                  {buyerData.orders.map(order => {
                    const statusStyle = getStatusStyle(order.order_status);
                    return (
                      <div
                        key={order.order_id}
                        style={{
                          borderBottom: '1px solid #f0f0f0',
                          padding: '20px 0',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ marginBottom: '8px' }}>
                            <strong style={{ fontSize: '16px', color: '#2c3e50' }}>
                              {order.animal_type}
                            </strong>
                            <span style={{ color: '#999', marginLeft: '10px', fontSize: '14px' }}>
                              {order.breed}
                            </span>
                          </div>
                          <div style={{ fontSize: '14px', color: '#666' }}>
                            Order #{order.order_id} • Seller: {order.seller_name}
                          </div>
                          <div style={{ fontSize: '13px', color: '#999', marginTop: '4px' }}>
                            {new Date(order.order_date).toLocaleDateString()}
                          </div>
                        </div>

                        <div style={{
                          fontSize: '18px',
                          fontWeight: '600',
                          color: '#2c3e50',
                          marginRight: '30px'
                        }}>
                          Rs {order.total_amount.toLocaleString()}
                        </div>

                        <span style={{
                          background: statusStyle.bg,
                          color: statusStyle.color,
                          padding: '6px 16px',
                          borderRadius: '20px',
                          fontSize: '13px',
                          fontWeight: '500',
                          minWidth: '100px',
                          textAlign: 'center'
                        }}>
                          {statusStyle.text}
                        </span>

                        <div style={{ marginLeft: '20px' }}>
                          {order.order_status === 'delivered' ? (
                            <button
                              onClick={() => navigate(`/review/${order.order_id}`, { state: { user, order } })}
                              style={{
                                padding: '8px 20px',
                                background: 'white',
                                color: '#666',
                                border: '1px solid #ddd',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                fontSize: '14px'
                              }}
                            >
                              Review
                            </button>
                          ) : (
                            <span style={{
                              color: '#ff9800',
                              fontWeight: '500',
                              fontSize: '14px'
                            }}>
                              Processing...
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <div style={{ 
          background: '#f8d7da', 
          color: '#721c24', 
          padding: '15px', 
          borderRadius: '8px', 
          marginTop: '20px' 
        }}>
          {error}
        </div>
      )}
    </div>
  );
}

export default BuyerDashboard;
