// frontend/src/pages/Dashboard.jsx

import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api'; 

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const user = location.state?.user || { full_name: 'Guest', user_type: 'visitor' };
  
  const [sellerData, setSellerData] = useState({ listings: [], stats: {} });

  useEffect(() => {
    // 1. Define the function INSIDE the effect
    const fetchSellerData = async () => {
      try {
        const idToUse = user.seller_id || user.user_id; 
        
        // Debug Log (Check your browser console!)
        console.log("Fetching for Seller ID:", idToUse);
        
        const response = await api.get(`/seller/dashboard?seller_id=${idToUse}`);
        setSellerData(response.data);
      } catch (error) {
        console.error("Failed to load dashboard data", error);
      }
    };

    // 2. Call it if user is a seller
    if (user.user_type === 'seller') {
      fetchSellerData();
    }
    
    // 3. Add dependencies (Safe now!)
  }, [user.user_type, user.seller_id, user.user_id]);

  const handleLogout = () => {
    navigate('/login');
  };

  // ... (The rest of your Return/JSX code remains exactly the same) ...
  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Mandi Dashboard 🐄</h1>
        <button onClick={handleLogout} style={{ padding: '8px 16px', background: '#d9534f', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Logout
        </button>
      </header>

      <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)', marginTop: '20px' }}>
        <h2>Welcome, {user.full_name}!</h2>
        <p>You are logged in as a: <strong>{user.user_type.toUpperCase()}</strong></p>
        
        <hr style={{ margin: '20px 0' }} />

        {/* --- SELLER VIEW --- */}
        {user.user_type === 'seller' && (
          <div>
            <h3>Seller Actions</h3>
            
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px' }}>
              <div style={{ background: '#e3f2fd', padding: '15px', borderRadius: '8px', flex: 1 }}>
                <h4>Total Sales</h4>
                <p style={{ fontSize: '24px', margin: 0 }}>{sellerData.stats.total_sales || 0}</p>
              </div>
              <div style={{ background: '#e8f5e9', padding: '15px', borderRadius: '8px', flex: 1 }}>
                <h4>Total Revenue</h4>
                <p style={{ fontSize: '24px', margin: 0 }}>Rs. {sellerData.stats.total_revenue || 0}</p>
              </div>
            </div>

            <button 
              style={{ padding: '15px', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', fontSize: '16px', cursor: 'pointer', width: '100%' }}
              onClick={() => navigate('/seller/create-listing', { state: { user } })}
            >
              + Create New Animal Listing
            </button>

            <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', border: '1px solid #ddd' }}>
              <h4>Your Current Listings</h4>
              
              {sellerData.listings.length === 0 ? (
                <p>No animals listed yet.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0 }}>
                  {sellerData.listings.map(animal => (
                    <li key={animal.animal_id} style={{ borderBottom: '1px solid #eee', padding: '15px 0', display: 'flex', gap: '15px' }}>
                      <div style={{ width: '100px', height: '100px', background: '#e9ecef', borderRadius: '8px', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                         {animal.image_url ? (
                            <img 
                              src={`http://127.0.0.1:5000${animal.image_url}`} 
                              alt={animal.animal_type} 
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                            />
                         ) : (
                            <span style={{ fontSize: '40px' }}>🐄</span>
                         )}
                      </div>
                      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        <div>
                          <strong style={{ fontSize: '1.1em' }}>{animal.animal_type}</strong> 
                          <span style={{ color: '#666' }}> ({animal.category}) - {animal.breed}</span>
                        </div>
                        <div style={{ fontSize: '0.9em', color: '#555', margin: '5px 0' }}>
                          Age: {animal.age_months}m | Weight: {animal.weight_kg}kg
                        </div>
                        <div>
                           <strong style={{ color: '#28a745' }}>Rs. {animal.price}</strong>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        {animal.is_available ? 
                          <span style={{ background: '#d4edda', color: '#155724', padding: '5px 10px', borderRadius: '15px', fontSize: '0.85em', fontWeight: 'bold' }}>Available</span> : 
                          <span style={{ background: '#f8d7da', color: '#721c24', padding: '5px 10px', borderRadius: '15px', fontSize: '0.85em', fontWeight: 'bold' }}>Sold</span>
                        }
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* --- BUYER VIEW --- */}
        {user.user_type === 'buyer' && (
          <div>
            <h3>Buyer Actions</h3>
            <p>Browse available livestock.</p>
            <button style={{ padding: '10px 20px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
              Browse Mandi Marketplace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;