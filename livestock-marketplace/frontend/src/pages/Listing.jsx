// frontend/src/pages/Listing.jsx
import React, { useEffect, useState } from 'react';
import ListingCard from '../components/ListingCard';
import { fetchListings } from '../services/api';

const Listing = () => {
    const [listings, setListings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const getListings = async () => {
            try {
                const data = await fetchListings();
                setListings(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        getListings();
    }, []);

    if (loading) return <div>Loading...</div>;
    if (error) return <div>Error: {error}</div>;

    return (
        <div>
            <h1>Livestock Listings</h1>
            <div className="listing-container">
                {listings.map(listing => (
                    <ListingCard key={listing.animal_id || listing.id} listing={listing} />
                ))}
            </div>
        </div>
    );
};

export default Listing;