// frontend/src/pages/ReviewPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation} from 'react-router-dom';
import api from '../services/api';

function ReviewPage() {
    const navigate = useNavigate();
    const location = useLocation();
    
    // Data passed from BuyerDashboard: user, order
    const { user, order: initialOrder } = location.state || {}; 

    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState('');

    // Ensure user and order data is available
    useEffect(() => {
        if (!user || !initialOrder) {
            setMessage("Error: Order or user data missing. Please navigate from the dashboard.");
        }
    }, [user, initialOrder]);


    const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
        setMessage("Please select a rating.");
        return;
    }
    
    // --- START CRITICAL CHECK ---
    const buyerId = user.buyer_id || user.user_id;
    const sellerId = initialOrder.seller_id;
    const orderId = initialOrder.order_id;
    
    if (!sellerId || !orderId || !buyerId) {
        setMessage("Error: Order or Seller ID is missing. Cannot submit.");
        console.error("Missing required IDs for submission:", { buyerId, sellerId, orderId });
        return;
    }
    // --- END CRITICAL CHECK ---
    
    setSubmitting(true);
    setMessage('');

    const reviewData = {
        buyer_id: parseInt(buyerId, 10),
        seller_id: parseInt(sellerId, 10), // Ensure it's treated as integer
        order_id: parseInt(orderId, 10),   // Ensure it's treated as integer
        rating: rating,
        comment: comment.trim(),
    };

        try {
            await api.post('/review', reviewData);
            setMessage('Review submitted successfully! Redirecting...');
            
            // Redirect back to dashboard after a delay
            setTimeout(() => navigate('/buyer-dashboard', { replace: true, state: { user } }), 2000);
            
        } catch (error) {
            console.error("Review submission error:", error);
            setMessage('You have already reviewed this order or an error occurred.');
            setSubmitting(false);
        }
    };
    
    // Helper for rendering star rating UI
    const renderStars = () => {
        return (
            <div style={{ fontSize: '30px', cursor: 'pointer', display: 'flex', gap: '5px' }}>
                {[1, 2, 3, 4, 5].map((starValue) => (
                    <span
                        key={starValue}
                        onClick={() => setRating(starValue)}
                        style={{ color: starValue <= rating ? '#ffc107' : '#e4e5e9' }}
                    >
                        ★
                    </span>
                ))}
            </div>
        );
    };

    if (!initialOrder || !user) {
        return <div style={{padding: '30px'}}>{message || "Loading..."}</div>;
    }

    return (
        <div style={{ maxWidth: '600px', margin: '50px auto', padding: '30px', background: 'white', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
            <h1 style={{ textAlign: 'center', color: '#2c3e50', marginBottom: '30px' }}>Rate Your Purchase</h1>
            
            <div style={{ marginBottom: '20px', padding: '15px', border: '1px solid #ddd', borderRadius: '8px' }}>
                <h3 style={{ margin: '0 0 5px 0', fontSize: '18px' }}>{initialOrder.animal_type} - {initialOrder.breed}</h3>
                <p style={{ margin: 0, color: '#6c757d' }}>Seller: {initialOrder.seller_name}</p>
                <p style={{ margin: '5px 0 0 0', fontWeight: 'bold' }}>Order #{initialOrder.order_id}</p>
            </div>

            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: '25px', textAlign: 'center' }}>
                    <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>Your Rating (1-5)</label>
                    {renderStars()}
                </div>

                <div style={{ marginBottom: '25px' }}>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Comment (Optional)</label>
                    <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share your experience..."
                        rows="4"
                        style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '5px', resize: 'vertical' }}
                    ></textarea>
                </div>

                {message && <p style={{ color: message.includes('success') ? 'green' : 'red', textAlign: 'center' }}>{message}</p>}

                <button
                    type="submit"
                    disabled={submitting || rating === 0}
                    style={{
                        width: '100%',
                        padding: '12px',
                        background: '#28a745',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        fontSize: '16px',
                        cursor: submitting ? 'not-allowed' : 'pointer',
                        opacity: submitting || rating === 0 ? 0.6 : 1
                    }}
                >
                    {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
            </form>
        </div>
    );
}

export default ReviewPage;