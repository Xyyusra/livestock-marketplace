// frontend/src/pages/Marketplace.jsx

import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

function Marketplace() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user;

  const [animals, setAnimals] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshMessage, setRefreshMessage] = useState('');

  // Fetch animals when component mounts or filter changes
  useEffect(() => {
    fetchAnimals();
  }, [filter]);

  const fetchAnimals = async () => {
    setLoading(true);
    try {
      const endpoint = filter === 'all' ? '/market' : `/market?category=${filter}`;
      const response = await api.get(endpoint);
      setAnimals(response.data);
      if (refreshMessage) {
        setRefreshMessage('');
      }
    } catch (error) {
      console.error("Failed to fetch market data", error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (animal) => {
    if (!user || user.user_type !== 'buyer') {
        alert("Please login as a Buyer to purchase.");
        return;
    }

    // Navigate directly to checkout page with animal data
    navigate('/checkout', { 
      state: { 
        animal: animal,
        user: user
      } 
    });
  };
  
  // If user state is lost (e.g., refresh), redirect to login
  if (!user) {
    navigate('/login', { replace: true });
    return null;
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{color: '#2c3e50'}}> Mandi Marketplace</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={fetchAnimals}
            style={{ 
              padding: '8px 15px', 
              cursor: 'pointer', 
              border: '1px solid #ddd',
              background: '#f8f9fa',
              borderRadius: '4px',
              fontWeight: '500'
            }}
          >
            🔄 Refresh
          </button>
          <button 
            onClick={() => navigate('/buyer-dashboard', { state: { user } })} 
            style={{ marginRight: '10px', padding: '8px 15px', cursor: 'pointer', border: '1px solid #ddd', borderRadius: '4px' }}
          >
            Dashboard
          </button>
        </div>
      </header>

      {/* Filter Bar */}
      <div style={{ background: 'white', padding: '15px', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)', marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <strong>Filter by:</strong>
        {['all', 'cow', 'buffalo', 'goat', 'sheep', 'camel', 'other'].map(cat => (
          <button 
            key={cat}
            onClick={() => setFilter(cat)}
            style={{ 
              padding: '8px 15px', 
              borderRadius: '20px', 
              border: '1px solid #ddd',
              background: filter === cat ? '#28a745' : '#f8f9fa',
              color: filter === cat ? 'white' : 'black',
              cursor: 'pointer',
              fontWeight: '500'
            }}
          >
            {cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {/* Grid of Animals */}
      {loading ? (
        <p style={{textAlign: 'center', padding: '50px'}}>Loading animals...</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '25px' }}>
            {animals.length === 0 ? (
            <p style={{gridColumn: '1 / -1', color: '#777', fontStyle: 'italic'}}>No animals found in this category.</p>
            ) : (
            animals.map(animal => (
                <div key={animal.animal_id} style={{ background: 'white', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', display: 'flex', flexDirection: 'column' }}>
                
                {/* Image */}
                <div style={{ height: '200px', background: '#ecf0f1', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {animal.image_url ? (
                    <img src={`http://127.0.0.1:5000${animal.image_url}`} alt={animal.animal_type} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                    <span style={{ fontSize: '50px' }}>🐄</span>
                    )}
                </div>

                {/* Content */}
                <div style={{ padding: '15px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start'}}>
                        <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2em', color: '#2c3e50' }}>{animal.animal_type}</h3>
                        <span style={{ fontSize: '1.1em', fontWeight: 'bold', color: '#27ae60' }}>Rs. {animal.price}</span>
                    </div>
                    
                    <p style={{ color: '#7f8c8d', fontSize: '0.9em', margin: '0 0 10px 0' }}>
                        {animal.breed} • {animal.age_months} months
                    </p>
                    
                    <p style={{ margin: '10px 0', flex: 1, fontSize: '0.95em', color: '#333' }}>
                        {animal.description.length > 80 ? animal.description.substring(0, 80) + "..." : animal.description}
                    </p>
                    
                    <div style={{ marginTop: '15px' }}>
                    {user && user.user_type === 'buyer' ? (
                        <button 
                        onClick={() => handleBuy(animal)}
                        style={{ width: '100%', padding: '12px', background: '#3498db', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                        Buy Now 🛒
                        </button>
                    ) : (
                        <button disabled style={{ width: '100%', padding: '10px', background: '#ddd', color: '#777', border: 'none', borderRadius: '8px', cursor: 'not-allowed' }}>
                            Login to Buy
                        </button>
                    )}
                    </div>
                </div>
                </div>
            ))
            )}
        </div>
      )}
    </div>
  );
}

export default Marketplace;