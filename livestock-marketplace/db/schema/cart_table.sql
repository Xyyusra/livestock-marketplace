-- Add this CART table to your database schema
-- Run this in your SQLite database

CREATE TABLE IF NOT EXISTS CART (
    cart_id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    buyer_id INTEGER NOT NULL,
    animal_id INTEGER NOT NULL,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (buyer_id) REFERENCES BUYER(buyer_id) ON DELETE CASCADE,
    FOREIGN KEY (animal_id) REFERENCES ANIMAL(animal_id) ON DELETE CASCADE,
    
    -- Ensure buyer can't add same animal twice
    UNIQUE(buyer_id, animal_id)
);

-- Index for faster cart queries
CREATE INDEX IF NOT EXISTS idx_cart_buyer ON CART(buyer_id);
CREATE INDEX IF NOT EXISTS idx_cart_animal ON CART(animal_id);

-- Sample data for testing (optional)
-- INSERT INTO CART (buyer_id, animal_id) VALUES (1, 1);
-- INSERT INTO CART (buyer_id, animal_id) VALUES (1, 3);