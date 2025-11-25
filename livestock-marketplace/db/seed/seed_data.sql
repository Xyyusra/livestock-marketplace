-- db/seed/seed_data.sql

-- Insert Dummy Users (password123 = a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3)

-- 1. SELLER
INSERT INTO SELLER (cnic, full_name, phone_number, email, address, verification_status, password_hash) VALUES
('42101-1234567-1', 'Ahmad Livestock Farm', '03001234567', 'ahmad.seller@mandi.pk', '123 Main Road, Lahore', 'verified', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3');

-- 2. BUYER
INSERT INTO BUYER (full_name, phone_number, email, address, password_hash) VALUES
('Faisal Buyer', '03339876543', 'faisal.buyer@mandi.pk', '45 Gulberg Street, Karachi', 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3');

-- 3. ANIMAL (Listed by Ahmad Livestock Farm - Seller ID 1)
INSERT INTO ANIMAL (seller_id, category, animal_type, breed, age_months, weight_kg, price, description, is_available) VALUES
(1, 'cow', 'Bull', 'Sahiwal', 36, 450.50, 250000.00, 'Pure breed Sahiwal bull, excellent health.', 1);

-- 4. ORDERS (Faisal Buyer (2) buys from Ahmad Farm (1))
INSERT INTO ORDERS (buyer_id, seller_id, total_amount, order_status, delivery_address) VALUES
(2, 1, 250000.00, 'confirmed', '45 Gulberg Street, Karachi');

-- 5. ORDER_ITEMS (Item details for Order ID 1, Animal ID 1)
INSERT INTO ORDER_ITEMS (order_id, animal_id, price_at_purchase) VALUES
(1, 1, 250000.00);

-- 6. PAYMENT (Payment for Order ID 1)
INSERT INTO PAYMENT (order_id, payment_method, payment_status, amount) VALUES
(1, 'bank_transfer', 'completed', 250000.00);

-- 7. DELIVERY (Delivery for Order ID 1)
INSERT INTO DELIVERY (order_id, delivery_date, delivery_status, delivery_address, tracking_info) VALUES
(1, date('now', '+7 days'), 'in_transit', '45 Gulberg Street, Karachi', 'TRK-MAN-9001');

-- 8. REVIEW (Buyer Faisal reviews Seller Ahmad for Order ID 1)
INSERT INTO REVIEW (buyer_id, seller_id, order_id, rating, comment) VALUES
(2, 1, 1, 5, 'Excellent animal and quick, professional service. Highly recommended seller!');