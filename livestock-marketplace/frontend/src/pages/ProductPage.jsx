// frontend/src/pages/ProductPage.jsx

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../services/api';

function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const user = location.state?.user;

  const [animal, setAnimal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Review State
  const [reviews, setReviews] = useState([]);
  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const response = await api.get(`/animals/${id}`);
        setAnimal(response.data.animal);
      } catch (err) {
        console.error("Error fetching animal:", err);
        setError("Failed to load animal details.");
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleShowReviews = async () => {
    setShowReviewsModal(true);
    if (reviews.length > 0) return;

    setReviewsLoading(true);
    try {
      const response = await api.get(`/sellers/${animal.seller_id}/reviews`);
      setReviews(response.data);
    } catch (err) {
      alert("Failed to load reviews");
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleAddToCart = async () => {
    if (!user || user.user_type !== 'buyer') {
      alert("Please login as a Buyer to add to cart.");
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
        alert("✅ Added to cart!");
      }
    } catch (err) {
      if (err.response?.data?.error === 'different_seller') {
        alert("⚠️ You can only buy from one seller at a time. Please clear your cart first.");
      } else {
        alert("Item already in cart or unavailable.");
      }
    }
  };

  const handleBuyNow = () => {
    if (!user || user.user_type !== 'buyer') {
      alert("Please login as a Buyer to purchase.");
      return;
    }
    navigate('/checkout', { state: { animal, user } });
  };

  const StarRating = ({ rating, count }) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <span key={i} style={{ color: i <= Math.round(rating) ? '#ffc107' : '#e4e5e9', fontSize: '20px' }}>★</span>
      );
    }
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
        <div style={{ display: 'flex' }}>{stars}</div>
        <span style={{ color: '#666', fontSize: '14px', marginLeft: '5px' }}>
          ({count} reviews)
        </span>
      </div>
    );
  };

  if (loading) return <div style={{ padding: '50px', textAlign: 'center' }}>Loading details...</div>;
  if (error || !animal) return <div style={{ padding: '50px', textAlign: 'center', color: 'red' }}>{error || "Animal not found"}</div>;

  return (
    <div style={{ maxWidth: '1000px', margin: '20px auto', padding: '20px' }}>
      
      {/* --- NEW: BACK BUTTON --- */}
      <button 
        onClick={() => navigate(-1)} 
        style={{ 
            marginBottom: '20px', 
            background: 'none', 
            border: 'none', 
            fontSize: '16px', 
            color: '#666', 
            cursor: 'pointer', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '5px' 
        }}
      >
        ← Back
      </button>

      <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap' }}>
        {/* Image Section */}
        <div style={{ flex: '1', minWidth: '300px' }}>
            <div style={{ width: '100%', height: '400px', background: '#f8f9fa', borderRadius: '12px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #dee2e6' }}>
            {animal.image_url ? (
                <img src={`http://127.0.0.1:5000${animal.image_url}`} alt={animal.animal_type} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
                <span style={{ fontSize: '80px' }}>🐄</span>
            )}
            </div>
        </div>

        {/* Details Section */}
        <div style={{ flex: '1', minWidth: '300px' }}>
            <span style={{ background: '#e8f5e9', color: '#2e7d32', padding: '6px 12px', borderRadius: '20px', fontSize: '14px', fontWeight: '600', textTransform: 'uppercase' }}>
            {animal.category}
            </span>

            <h1 style={{ margin: '15px 0 10px 0', fontSize: '2.5rem', color: '#2c3e50' }}>
            {animal.breed} {animal.animal_type}
            </h1>

            {/* Seller Rating Box */}
            <div style={{ marginBottom: '20px', padding: '15px', background: '#fff', border: '1px solid #eee', borderRadius: '8px' }}>
            <p style={{ margin: '0 0 5px 0', color: '#666', fontSize: '14px' }}>Sold by:</p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#333' }}>
                {animal.seller_name} {animal.verification_status === 'verified' && '✅'}
                </span>
                <div style={{ textAlign: 'right' }}>
                    <StarRating rating={animal.seller_rating || 0} count={animal.seller_review_count || 0} />
                    
                    {animal.seller_review_count > 0 && (
                        <button 
                            onClick={handleShowReviews}
                            style={{ background: 'none', border: 'none', color: '#0056b3', textDecoration: 'underline', cursor: 'pointer', fontSize: '13px', marginTop: '4px' }}
                        >
                            See all reviews
                        </button>
                    )}
                </div>
            </div>
            </div>

            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#28a745', marginBottom: '20px' }}>
            Rs {new Intl.NumberFormat('en-PK').format(animal.price)}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '30px' }}>
            <div style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px' }}>
                <span style={{ display: 'block', color: '#666', fontSize: '13px' }}>Age</span>
                <strong style={{ fontSize: '18px' }}>{animal.age_months} months</strong>
            </div>
            <div style={{ background: '#f8f9fa', padding: '15px', borderRadius: '8px' }}>
                <span style={{ display: 'block', color: '#666', fontSize: '13px' }}>Weight</span>
                <strong style={{ fontSize: '18px' }}>{animal.weight_kg} kg</strong>
            </div>
            </div>

            <div style={{ marginBottom: '30px' }}>
            <h3 style={{ fontSize: '18px', marginBottom: '10px' }}>Description</h3>
            <p style={{ lineHeight: '1.6', color: '#555' }}>
                {animal.description || "No specific description provided by the seller."}
            </p>
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
            {user && user.user_type === 'buyer' ? (
                <>
                    <button onClick={handleAddToCart} style={{ flex: 1, padding: '15px', background: 'white', border: '2px solid #28a745', color: '#28a745', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px' }}>Add to Cart</button>
                    <button onClick={handleBuyNow} style={{ flex: 1, padding: '15px', background: '#28a745', border: 'none', color: 'white', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px', boxShadow: '0 4px 6px rgba(40,167,69,0.2)' }}>Buy Now</button>
                </>
            ) : (
                <button disabled style={{ width: '100%', padding: '15px', background: '#ddd', color: '#666', border: 'none', borderRadius: '8px', cursor: 'not-allowed' }}>Login as Buyer to Purchase</button>
            )}
            </div>
        </div>
      </div>

      {/* Reviews Modal */}
      {showReviewsModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
            <div style={{ background: 'white', padding: '30px', borderRadius: '12px', maxWidth: '600px', width: '90%', maxHeight: '80vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
                    <h2 style={{ margin: 0, color: '#2c3e50' }}>Seller Reviews</h2>
                    <button onClick={() => setShowReviewsModal(false)} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#666' }}>&times;</button>
                </div>

                {reviewsLoading ? (
                    <p style={{ textAlign: 'center', color: '#666' }}>Loading reviews...</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {reviews.length === 0 ? (
                            <p>No reviews found.</p>
                        ) : (
                            reviews.map((rev) => (
                                <div key={rev.review_id} style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '15px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                        <strong style={{ color: '#2c3e50' }}>{rev.buyer_name}</strong>
                                        <span style={{ color: '#999', fontSize: '13px' }}>{new Date(rev.review_date).toLocaleDateString()}</span>
                                    </div>
                                    <div style={{ color: '#ffc107', marginBottom: '5px', fontSize: '14px' }}>
                                        {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                                    </div>
                                    <div style={{ fontSize: '13px', color: '#6c757d', marginBottom: '8px', fontStyle: 'italic', background: '#f8f9fa', padding: '5px 10px', borderRadius: '4px', display: 'inline-block' }}>
                                        Purchased: {rev.items_bought}
                                    </div>
                                    <p style={{ margin: 0, color: '#444', lineHeight: '1.5' }}>{rev.comment}</p>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>
        </div>
      )}

    </div>
  );
}

export default ProductPage;