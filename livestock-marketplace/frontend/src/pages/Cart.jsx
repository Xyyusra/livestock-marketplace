// frontend/src/pages/Cart.jsx

import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

function Cart() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user;

  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    if (!user || user.user_type !== 'buyer') {
      navigate('/login', { replace: true });
      return;
    }
    fetchCart();
  }, [user, navigate]);

  const fetchCart = async () => {
    setLoading(true);
    try {
      const buyerId = user.buyer_id || user.user_id;
      const response = await api.get(`/buyer/cart?buyer_id=${buyerId}`);
      setCartItems(response.data.cart);
    } catch (error) {
      console.error("Failed to fetch cart", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (animalId) => {
    try {
      const buyerId = user.buyer_id || user.user_id;
      await api.delete('/buyer/cart/remove', {
        data: { buyer_id: buyerId, animal_id: animalId }
      });
      fetchCart();
    } catch (error) {
      console.error("Failed to remove item", error);
      alert("Failed to remove item from cart");
    }
  };

  const handleClearCart = async () => {
    try {
      const buyerId = user.buyer_id || user.user_id;
      await api.delete(`/buyer/cart/clear?buyer_id=${buyerId}`);
      setShowClearConfirm(false);
      fetchCart();
      alert("✅ Cart cleared successfully!");
    } catch (error) {
      console.error("Failed to clear cart", error);
      alert("❌ Failed to clear cart");
    }
  };

  const handleCheckout = async () => {
    if (!deliveryAddress.trim()) {
      alert("Please enter delivery address");
      return;
    }

    if (cartItems.length === 0) {
      alert("Cart is empty");
      return;
    }

    try {
      const buyerId = user.buyer_id || user.user_id;
      const response = await api.post('/checkout/cart', {
        buyer_id: buyerId,
        delivery_address: deliveryAddress,
        payment_method: paymentMethod
      });

      alert("✅ Order placed successfully!");
      navigate('/buyer-dashboard', { state: { user } });
    } catch (error) {
      console.error("Checkout failed", error);
      alert(error.response?.data?.detail || "❌ Checkout failed");
    }
  };

  const totalAmount = cartItems.reduce((sum, item) => sum + item.price, 0);
  const sellerName = cartItems.length > 0 ? cartItems[0].seller_name : '';
  const sellerPhone = cartItems.length > 0 ? cartItems[0].seller_phone : '';

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading cart...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ color: '#2c3e50' }}>🛒 Shopping Cart</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => navigate('/market', { state: { user } })}
            style={{ 
              padding: '8px 15px', 
              cursor: 'pointer', 
              border: '1px solid #ddd',
              background: '#f8f9fa',
              borderRadius: '4px',
              fontWeight: '500'
            }}
          >
            Continue Shopping
          </button>
          <button 
            onClick={() => navigate('/buyer-dashboard', { state: { user } })} 
            style={{ padding: '8px 15px', cursor: 'pointer', border: '1px solid #ddd', borderRadius: '4px' }}
          >
            Dashboard
          </button>
        </div>
      </header>

      {cartItems.length === 0 ? (
        <div style={{ 
          textAlign: 'center', 
          padding: '100px 20px',
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 2px 5px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>🛒</div>
          <h2 style={{ color: '#999', marginBottom: '10px' }}>Your cart is empty</h2>
          <p style={{ color: '#666', marginBottom: '30px' }}>
            Add some animals to your cart to get started!
          </p>
          <button
            onClick={() => navigate('/market', { state: { user } })}
            style={{
              padding: '12px 24px',
              background: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '16px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
          {/* Cart Items */}
          <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)' }}>
            {/* Seller Info Header */}
            <div style={{ 
              marginBottom: '20px', 
              paddingBottom: '15px', 
              borderBottom: '2px solid #f0f0f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div>
                <h3 style={{ margin: '0 0 5px 0', color: '#2c3e50' }}>
                  Seller: {sellerName}
                </h3>
                <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>
                  📞 {sellerPhone}
                </p>
              </div>
              <button
                onClick={() => setShowClearConfirm(true)}
                style={{
                  padding: '8px 16px',
                  background: '#fff',
                  color: '#dc3545',
                  border: '1px solid #dc3545',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500',
                  fontSize: '14px'
                }}
              >
                🗑️ Clear Cart
              </button>
            </div>

            {/* Info Banner */}
            <div style={{
              background: '#e7f3ff',
              border: '1px solid #b3d9ff',
              borderRadius: '6px',
              padding: '12px 15px',
              marginBottom: '20px',
              fontSize: '14px',
              color: '#0056b3'
            }}>
              ℹ️ All items in your cart are from the same seller. You can add more items from <strong>{sellerName}</strong> or clear your cart to order from a different seller.
            </div>

            {/* Cart Items List */}
            {cartItems.map(item => (
              <div 
                key={item.cart_id}
                style={{
                  display: 'flex',
                  gap: '15px',
                  padding: '15px',
                  marginBottom: '15px',
                  border: '1px solid #e9ecef',
                  borderRadius: '8px',
                  transition: 'box-shadow 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'}
                onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
              >
                <div style={{ 
                  width: '120px', 
                  height: '120px', 
                  background: '#ecf0f1',
                  borderRadius: '8px',
                  overflow: 'hidden',
                  flexShrink: 0
                }}>
                  {item.image_url ? (
                    <img 
                      src={`http://127.0.0.1:5000${item.image_url}`} 
                      alt={item.animal_type} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    />
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                      <span style={{ fontSize: '40px' }}>🐄</span>
                    </div>
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '18px', color: '#2c3e50' }}>
                    {item.animal_type}
                  </h4>
                  <p style={{ color: '#666', fontSize: '14px', margin: '0 0 8px 0' }}>
                    {item.breed} • {item.age_months} months • {item.weight_kg} kg
                  </p>
                  <p style={{ color: '#666', fontSize: '14px', margin: 0 }}>
                    Category: <span style={{ 
                      background: '#f8f9fa', 
                      padding: '2px 8px', 
                      borderRadius: '12px',
                      textTransform: 'capitalize'
                    }}>
                      {item.category}
                    </span>
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#27ae60', margin: 0 }}>
                    Rs. {item.price.toLocaleString()}
                  </p>
                  <button
                    onClick={() => handleRemove(item.animal_id)}
                    style={{
                      padding: '6px 12px',
                      background: '#dc3545',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: '500'
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Checkout Summary */}
          <div style={{ background: 'white', borderRadius: '8px', padding: '20px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)', height: 'fit-content', position: 'sticky', top: '20px' }}>
            <h3 style={{ margin: '0 0 20px 0', color: '#2c3e50' }}>Order Summary</h3>
            
            <div style={{ marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px solid #e9ecef' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: '#666' }}>Items ({cartItems.length})</span>
                <span style={{ fontWeight: '500' }}>Rs. {totalAmount.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 'bold', color: '#2c3e50' }}>
                <span>Total</span>
                <span style={{ color: '#27ae60' }}>Rs. {totalAmount.toLocaleString()}</span>
              </div>
            </div>

            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#2c3e50', fontWeight: '500' }}>
                Delivery Address *
              </label>
              <textarea
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Enter complete delivery address"
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '14px',
                  minHeight: '80px',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
                required
              />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#2c3e50', fontWeight: '500' }}>
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  fontSize: '14px',
                  fontFamily: 'inherit'
                }}
              >
                <option value="cash_on_delivery">💵 Cash on Delivery</option>
                <option value="online_payment">💳 Online Payment</option>
              </select>
            </div>

            <button
              onClick={handleCheckout}
              style={{
                width: '100%',
                padding: '14px',
                background: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontSize: '16px',
                fontWeight: 'bold',
                cursor: 'pointer',
                transition: 'background 0.2s'
              }}
              onMouseOver={(e) => e.currentTarget.style.background = '#218838'}
              onMouseOut={(e) => e.currentTarget.style.background = '#28a745'}
            >
              Place Order • Rs. {totalAmount.toLocaleString()}
            </button>
          </div>
        </div>
      )}

      {/* Clear Cart Confirmation Modal */}
      {showClearConfirm && (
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
            borderRadius: '12px',
            padding: '30px',
            maxWidth: '450px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
          }}>
            <h3 style={{ margin: '0 0 15px 0', color: '#dc3545', fontSize: '20px' }}>
              🗑️ Clear Cart?
            </h3>
            <p style={{ color: '#666', marginBottom: '20px', lineHeight: '1.6' }}>
              Are you sure you want to remove all {cartItems.length} item{cartItems.length !== 1 ? 's' : ''} from your cart? 
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowClearConfirm(false)}
                style={{
                  padding: '10px 20px',
                  background: '#f8f9fa',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleClearCart}
                style={{
                  padding: '10px 20px',
                  background: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Yes, Clear Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Cart;