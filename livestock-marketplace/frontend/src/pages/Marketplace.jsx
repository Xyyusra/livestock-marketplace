// frontend/src/pages/Marketplace.jsx

import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

function Marketplace() {
    const navigate = useNavigate();
    const location = useLocation();
    const user = location.state?.user;

    const [animals, setAnimals] = useState([]);
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [cartCount, setCartCount] = useState(0);
    const [showWarningModal, setShowWarningModal] = useState(false);
    const [pendingAnimal, setPendingAnimal] = useState(null);
    const [currentCartSeller, setCurrentCartSeller] = useState(null);

    const fetchCartCount = useCallback(async () => {
        try {
            const buyerId = user.buyer_id || user.user_id;
            const response = await api.get(`/buyer/cart?buyer_id=${buyerId}`);
            const cartItems = response.data.cart;
            setCartCount(cartItems.length);
            
            if (cartItems.length > 0) {
                setCurrentCartSeller({
                    name: cartItems[0].seller_name,
                    id: cartItems[0].seller_id
                });
            } else {
                setCurrentCartSeller(null);
            }
        } catch (error) {
            console.error("Failed to fetch cart count", error);
        }
    }, [user]);

    // ENHANCED: Fetch animals with seller ratings from vw_available_animals
    const fetchAnimals = useCallback(async () => {
        setLoading(true);
        try {
            const endpoint = filter === 'all' ? '/market' : `/market?category=${filter}`;
            const response = await api.get(endpoint);
            // Data now includes seller_avg_rating and seller_review_count from view
            setAnimals(response.data);
        } catch (error) {
            console.error("Failed to fetch market data", error);
        } finally {
            setLoading(false);
        }
    }, [filter]);

    const handleClearAndAdd = useCallback(async () => {
        try {
            const buyerId = user.buyer_id || user.user_id;
            
            await api.delete(`/buyer/cart/clear?buyer_id=${buyerId}`);
            
            await api.post('/buyer/cart/add', {
                buyer_id: buyerId,
                animal_id: pendingAnimal.animal_id,
                seller_id: pendingAnimal.seller_id
            });

            alert("✅ Cart cleared and item added!");
            fetchCartCount();
            setShowWarningModal(false);
            setPendingAnimal(null);
        } catch (error) {
            alert("❌ Failed to update cart");
        }
    }, [user, pendingAnimal, fetchCartCount]);

    const handleAddToCart = useCallback(async (animal) => {
        if (!user || user.user_type !== 'buyer') {
            alert("Please login as a Buyer to add items to cart.");
            return;
        }

        try {
            const buyerId = user.buyer_id || user.user_id;
            const response = await api.post('/buyer/cart/add', {
                buyer_id: buyerId,
                animal_id: animal.animal_id,
                seller_id: animal.seller_id
            });

            if (response.data.success) {
                alert("✅ Item added to cart successfully!");
                fetchCartCount();
            }
        } catch (error) {
            if (error.response?.data?.error === 'different_seller') {
                setPendingAnimal(animal);
                setShowWarningModal(true);
            } else if (error.response?.data?.error === 'Item already in cart') {
                alert("ℹ️ This item is already in your cart");
            } else {
                alert(error.response?.data?.message || "Failed to add to cart");
            }
        }
    }, [user, fetchCartCount]);

    const handleBuy = useCallback((animal) => {
        if (!user || user.user_type !== 'buyer') {
            alert("Please login as a Buyer to purchase.");
            return;
        }

        navigate('/checkout', { 
            state: { 
                animal: animal,
                user: user
            } 
        });
    }, [user, navigate]);

    useEffect(() => {
        fetchAnimals();
        if (user && user.user_type === 'buyer') {
            fetchCartCount();
        }
    }, [filter, fetchAnimals, fetchCartCount, user]);

    if (!user) {
        navigate('/login', { replace: true });
        return null;
    }

    // Helper to render star rating
    const renderStars = (rating) => {
        const fullStars = Math.floor(rating);
        const hasHalfStar = rating % 1 >= 0.5;
        return (
            <span style={{ color: '#ffc107', fontSize: '14px' }}>
                {'★'.repeat(fullStars)}
                {hasHalfStar && '⯨'}
                {'☆'.repeat(5 - fullStars - (hasHalfStar ? 1 : 0))}
            </span>
        );
    };

    return (
        <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h1 style={{color: '#2c3e50'}}>🐄 Mandi Marketplace</h1>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    {user && user.user_type === 'buyer' && (
                        <button 
                            onClick={() => navigate('/cart', { state: { user } })}
                            style={{ 
                                padding: '8px 15px', 
                                cursor: 'pointer', 
                                border: '1px solid #28a745',
                                background: '#28a745',
                                color: 'white',
                                borderRadius: '4px',
                                fontWeight: '500',
                                position: 'relative'
                            }}
                        >
                            🛒 Cart
                            {cartCount > 0 && (
                                <span style={{
                                    position: 'absolute',
                                    top: '-8px',
                                    right: '-8px',
                                    background: '#dc3545',
                                    color: 'white',
                                    borderRadius: '50%',
                                    width: '22px',
                                    height: '22px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '12px',
                                    fontWeight: 'bold'
                                }}>
                                    {cartCount}
                                </span>
                            )}
                        </button>
                    )}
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
                        style={{ padding: '8px 15px', cursor: 'pointer', border: '1px solid #ddd', borderRadius: '4px' }}
                    >
                        Dashboard
                    </button>
                </div>
            </header>

            {/* Current Cart Info Banner */}
            {currentCartSeller && (
                <div style={{
                    background: '#e7f3ff',
                    border: '1px solid #b3d9ff',
                    borderRadius: '8px',
                    padding: '15px 20px',
                    marginBottom: '20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <div>
                        <span style={{ fontSize: '16px', color: '#0056b3', fontWeight: '500' }}>
                            ℹ️ Your cart has {cartCount} item{cartCount !== 1 ? 's' : ''} from seller: <strong>{currentCartSeller.name}</strong>
                        </span>
                        <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#666' }}>
                            You can only order from one seller at a time. Add more items from this seller or clear your cart.
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/cart', { state: { user } })}
                        style={{
                            padding: '8px 16px',
                            background: '#0056b3',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '14px'
                        }}
                    >
                        View Cart
                    </button>
                </div>
            )}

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

            {/* Grid of Animals - ENHANCED with seller ratings */}
            {loading ? (
                <p style={{textAlign: 'center', padding: '50px'}}>Loading animals...</p>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '25px' }}>
                    {animals.length === 0 ? (
                        <p style={{gridColumn: '1 / -1', color: '#777', fontStyle: 'italic'}}>No animals found in this category.</p>
                    ) : (
                        animals.map(animal => (
                            <div 
                                key={animal.animal_id}
                                onClick={() => navigate(`/animal/${animal.animal_id}`, { state: { user } })} 
                                style={{ 
                                    background: 'white', 
                                    borderRadius: '12px', 
                                    overflow: 'hidden', 
                                    boxShadow: '0 4px 15px rgba(0,0,0,0.1)', 
                                    display: 'flex', 
                                    flexDirection: 'column',
                                    cursor: 'pointer',
                                    transition: 'transform 0.2s, box-shadow 0.2s'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = 'translateY(-4px)';
                                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.15)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = 'translateY(0)';
                                    e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)';
                                }}
                            >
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

                                    {/* NEW: Seller Rating Display (from vw_available_animals) */}
                                    <div style={{ 
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        gap: '8px',
                                        padding: '8px 0',
                                        borderTop: '1px solid #f0f0f0',
                                        borderBottom: '1px solid #f0f0f0',
                                        marginBottom: '10px'
                                    }}>
                                        <span style={{ fontSize: '12px', color: '#666', fontWeight: '600' }}>
                                            Seller: {animal.seller_name}
                                        </span>
                                        {animal.seller_review_count > 0 ? (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                {renderStars(animal.seller_avg_rating)}
                                                <span style={{ fontSize: '12px', color: '#999' }}>
                                                    ({animal.seller_review_count})
                                                </span>
                                            </div>
                                        ) : (
                                            <span style={{ fontSize: '11px', color: '#999', fontStyle: 'italic' }}>
                                                New seller
                                            </span>
                                        )}
                                    </div>
                                    
                                    <p style={{ margin: '10px 0', flex: 1, fontSize: '0.95em', color: '#333' }}>
                                        {animal.description && animal.description.length > 80 ? animal.description.substring(0, 80) + "..." : animal.description || "No description available"}
                                    </p>
                                    
                                    <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }} onClick={(e) => e.stopPropagation()}>
                                        {user && user.user_type === 'buyer' ? (
                                            <>
                                                <button 
                                                    onClick={() => handleAddToCart(animal)}
                                                    style={{ 
                                                        flex: 1,
                                                        padding: '12px', 
                                                        background: '#28a745', 
                                                        color: 'white', 
                                                        border: 'none', 
                                                        borderRadius: '8px', 
                                                        cursor: 'pointer', 
                                                        fontWeight: 'bold',
                                                        fontSize: '14px'
                                                    }}
                                                >
                                                    Add to Cart 🛒
                                                </button>
                                                <button 
                                                    onClick={() => handleBuy(animal)}
                                                    style={{ 
                                                        flex: 1,
                                                        padding: '12px', 
                                                        background: '#3498db', 
                                                        color: 'white', 
                                                        border: 'none', 
                                                        borderRadius: '8px', 
                                                        cursor: 'pointer', 
                                                        fontWeight: 'bold',
                                                        fontSize: '14px'
                                                    }}
                                                >
                                                    Buy Now
                                                </button>
                                            </>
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

            {/* Warning Modal */}
            {showWarningModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '30px',
                        maxWidth: '550px',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                        animation: 'slideIn 0.3s ease-out'
                    }}>
                        <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '12px', 
                            marginBottom: '20px',
                            paddingBottom: '15px',
                            borderBottom: '2px solid #f0f0f0'
                        }}>
                            <span style={{ fontSize: '32px' }}>⚠️</span>
                            <h3 style={{ margin: 0, color: '#dc3545', fontSize: '22px' }}>
                                Different Seller Detected
                            </h3>
                        </div>

                        <div style={{ marginBottom: '25px' }}>
                            <div style={{ 
                                background: '#fff3cd', 
                                border: '1px solid #ffc107',
                                borderRadius: '8px',
                                padding: '15px',
                                marginBottom: '15px'
                            }}>
                                <p style={{ margin: '0 0 10px 0', color: '#856404', fontWeight: '600', fontSize: '15px' }}>
                                    📦 Current Cart:
                                </p>
                                <p style={{ margin: 0, color: '#856404', fontSize: '14px' }}>
                                    {cartCount} item{cartCount !== 1 ? 's' : ''} from <strong>{currentCartSeller?.name}</strong>
                                </p>
                            </div>

                            <p style={{ color: '#666', marginBottom: '15px', lineHeight: '1.7', fontSize: '15px' }}>
                                You can only purchase animals from one seller per order. 
                                To add this item, you need to either:
                            </p>

                            <ul style={{ 
                                color: '#666', 
                                lineHeight: '1.8',
                                paddingLeft: '25px',
                                margin: '15px 0'
                            }}>
                                <li>Clear your current cart and start fresh, or</li>
                                <li>Complete your current order first, then come back</li>
                            </ul>
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                onClick={() => {
                                    setShowWarningModal(false);
                                    setPendingAnimal(null);
                                }}
                                style={{
                                    flex: 1,
                                    padding: '12px 20px',
                                    background: '#f8f9fa',
                                    color: '#495057',
                                    border: '1px solid #dee2e6',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    fontSize: '15px'
                                }}
                            >
                                Cancel
                            </button>
                            
                            <button
                                onClick={() => navigate('/cart', { state: { user } })}
                                style={{
                                    flex: 1,
                                    padding: '12px 20px',
                                    background: '#0056b3',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    fontSize: '15px'
                                }}
                            >
                                View Cart
                            </button>
                            
                            <button
                                onClick={handleClearAndAdd}
                                style={{
                                    flex: 1,
                                    padding: '12px 20px',
                                    background: '#dc3545',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '8px',
                                    cursor: 'pointer',
                                    fontWeight: '600',
                                    fontSize: '15px'
                                }}
                            >
                                Clear & Add This
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Marketplace;