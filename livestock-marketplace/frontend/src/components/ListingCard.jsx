import React from 'react';

const ListingCard = ({ listing }) => {
    return (
        <div className="listing-card">
            <img src={listing.imageUrl} alt={listing.title} />
            <h3>{listing.title}</h3>
            <p>{listing.description}</p>
            <p>Price: ${listing.price}</p>
            <button onClick={() => alert(`Contacting seller for ${listing.title}`)}>Contact Seller</button>
        </div>
    );
};

export default ListingCard;