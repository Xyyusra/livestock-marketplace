import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

const DELIVERY_CHARGE = 2000; // PKR

function Checkout() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const animal = location.state?.animal;
  const user = location.state?.user;

  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    phone_number: user?.phone_number || '',
    address: user?.address || '',
    payment_method: 'cash_on_delivery'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Redirect if no animal or user data
  useEffect(() => {
    if (!animal || !user || user.user_type !== 'buyer') {
      navigate('/market', { replace: true });
    }
  }, [animal, user, navigate]);

  // Calculate totals
  const animalPrice = animal?.price || 0;
  const deliveryCharge = DELIVERY_CHARGE;
  const totalAmount = animalPrice + deliveryCharge;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError(null);
  };

  const handleConfirmOrder = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate required fields
    if (!formData.full_name || !formData.phone_number || !formData.address || !formData.payment_method) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    try {
      const orderData = {
        buyer_id: user.buyer_id || user.user_id,
        animal_id: animal.animal_id,
        seller_id: animal.seller_id,
        delivery_address: formData.address,
        payment_method: formData.payment_method,
        total_amount: totalAmount
      };

      const response = await api.post('/checkout', orderData);

      if (response.status === 201 || response.status === 200) {
        alert(`Order confirmed! Order ID: ${response.data.order_id}`);
        // Redirect to buyer dashboard to see the order
        navigate('/buyer-dashboard', { state: { user } });
      }
    } catch (err) {
      const errorMessage = err.response?.data?.detail || 'Failed to confirm order. Please try again.';
      setError(errorMessage);
      console.error('Checkout error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!animal || !user) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading checkout...</p>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f8f9fa',
      padding: '30px 20px',
      maxWidth: '1200px',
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
          Checkout
        </h1>
        <button
          onClick={() => navigate('/market', { state: { user } })}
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
          Continue Shopping
        </button>
      </div>

      {/* Main Content */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '30px'
      }}>
        {/* Left: Order Summary */}
        <div style={{
          background: 'white',
          padding: '25px',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
          height: 'fit-content'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px', color: '#2c3e50' }}>
            Order Summary
          </h2>

          {/* Animal Card */}
          <div style={{
            background: '#f8f9fa',
            padding: '15px',
            borderRadius: '6px',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', gap: '15px' }}>
              {/* Image */}
              <div style={{
                width: '80px',
                height: '80px',
                background: '#ecf0f1',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0
              }}>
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

              {/* Details */}
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 5px 0', fontSize: '16px', color: '#2c3e50' }}>
                  {animal.animal_type} - {animal.breed}
                </h3>
                <p style={{ margin: '0 0 5px 0', fontSize: '13px', color: '#6c757d' }}>
                  Category: {animal.category}
                </p>
                <p style={{ margin: '0 0 5px 0', fontSize: '13px', color: '#6c757d' }}>
                  Age: {animal.age_months} months
                </p>
                <p style={{ margin: '0', fontSize: '13px', color: '#6c757d' }}>
                  Weight: {animal.weight_kg} kg
                </p>
              </div>
            </div>
          </div>

          {/* Price Breakdown */}
          <div style={{
            borderTop: '1px solid #dee2e6',
            borderBottom: '1px solid #dee2e6',
            padding: '15px 0',
            marginBottom: '20px'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '10px'
            }}>
              <span style={{ color: '#6c757d' }}>Animal Price:</span>
              <span style={{ fontWeight: '500', color: '#2c3e50' }}>Rs. {animalPrice.toLocaleString()}</span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '10px'
            }}>
              <span style={{ color: '#6c757d' }}>Delivery Charge:</span>
              <span style={{ fontWeight: '500', color: '#2c3e50' }}>Rs. {deliveryCharge.toLocaleString()}</span>
            </div>
          </div>

          {/* Total */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px'
          }}>
            <span style={{ fontSize: '18px', fontWeight: '600', color: '#2c3e50' }}>Total Amount:</span>
            <span style={{ fontSize: '24px', fontWeight: '700', color: '#27ae60' }}>
              Rs. {totalAmount.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Right: Delivery & Payment Form */}
        <div style={{
          background: 'white',
          padding: '25px',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px', color: '#2c3e50' }}>
            Delivery Details
          </h2>

          <form onSubmit={handleConfirmOrder}>
            {/* Full Name */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                fontWeight: '500',
                color: '#2c3e50',
                fontSize: '14px'
              }}>
                Full Name
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #dee2e6',
                  borderRadius: '4px',
                  fontSize: '14px',
                  boxSizing: 'border-box'
                }}
                required
              />
            </div>

            {/* Phone Number */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                fontWeight: '500',
                color: '#2c3e50',
                fontSize: '14px'
              }}>
                Phone Number
              </label>
              <input
                type="tel"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #dee2e6',
                  borderRadius: '4px',
                  fontSize: '14px',
                  boxSizing: 'border-box'
                }}
                required
              />
            </div>

            {/* Delivery Address */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                fontWeight: '500',
                color: '#2c3e50',
                fontSize: '14px'
              }}>
                Delivery Address
              </label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows="4"
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #dee2e6',
                  borderRadius: '4px',
                  fontSize: '14px',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit',
                  resize: 'vertical'
                }}
                required
              />
            </div>

            {/* Payment Method */}
            <div style={{ marginBottom: '25px' }}>
              <label style={{
                display: 'block',
                marginBottom: '12px',
                fontWeight: '500',
                color: '#2c3e50',
                fontSize: '14px'
              }}>
                Payment Method
              </label>

              {/* Cash on Delivery */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  padding: '12px',
                  border: formData.payment_method === 'cash_on_delivery' ? '2px solid #27ae60' : '1px solid #dee2e6',
                  borderRadius: '4px',
                  background: formData.payment_method === 'cash_on_delivery' ? '#f0fdf4' : 'white',
                  transition: 'all 0.2s ease'
                }}>
                  <input
                    type="radio"
                    name="payment_method"
                    value="cash_on_delivery"
                    checked={formData.payment_method === 'cash_on_delivery'}
                    onChange={handleChange}
                    style={{ cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontWeight: '500', color: '#2c3e50' }}>Cash on Delivery</div>
                    <div style={{ fontSize: '12px', color: '#6c757d' }}>Pay when the animal is delivered</div>
                  </div>
                </label>
              </div>

              {/* Online Payment */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer',
                  padding: '12px',
                  border: formData.payment_method === 'online_payment' ? '2px solid #27ae60' : '1px solid #dee2e6',
                  borderRadius: '4px',
                  background: formData.payment_method === 'online_payment' ? '#f0fdf4' : 'white',
                  transition: 'all 0.2s ease'
                }}>
                  <input
                    type="radio"
                    name="payment_method"
                    value="online_payment"
                    checked={formData.payment_method === 'online_payment'}
                    onChange={handleChange}
                    style={{ cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ fontWeight: '500', color: '#2c3e50' }}>Online Payment</div>
                    <div style={{ fontSize: '12px', color: '#6c757d' }}>Pay securely online</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div style={{
                background: '#f8d7da',
                color: '#721c24',
                padding: '12px',
                borderRadius: '4px',
                marginBottom: '15px',
                fontSize: '14px'
              }}>
                {error}
              </div>
            )}

            {/* Confirm Button */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '12px',
                background: loading ? '#ccc' : '#27ae60',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'background 0.2s ease'
              }}
            >
              {loading ? 'Processing Order...' : 'Confirm Order'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
