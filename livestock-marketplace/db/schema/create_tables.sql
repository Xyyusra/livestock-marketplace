-- Drop existing tables (IF EXISTS is safer in SQLite)
DROP TABLE IF EXISTS REVIEW;
DROP TABLE IF EXISTS DELIVERY;
DROP TABLE IF EXISTS PAYMENT;
DROP TABLE IF EXISTS ORDER_ITEMS;
DROP TABLE IF EXISTS BID; -- This table will be removed
DROP TABLE IF EXISTS ORDERS;
DROP TABLE IF EXISTS ANIMAL;
DROP TABLE IF EXISTS SELLER;
DROP TABLE IF EXISTS BUYER;
DROP TABLE IF EXISTS CART;

-- SELLER Table
CREATE TABLE SELLER (
    seller_id INTEGER PRIMARY KEY AUTOINCREMENT,
    cnic TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    address TEXT,
    verification_status TEXT DEFAULT 'pending' 
        CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    registration_date TEXT DEFAULT (datetime('now', 'localtime')),
    password_hash TEXT NOT NULL,
    total_revenue REAL DEFAULT 0
);

-- BUYER Table
CREATE TABLE BUYER (
    buyer_id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    address TEXT,
    registration_date TEXT DEFAULT (datetime('now', 'localtime')),
    password_hash TEXT NOT NULL
);

-- ANIMAL Table (removed animal_type, added gender)
CREATE TABLE ANIMAL (
    animal_id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER NOT NULL,
    category TEXT NOT NULL 
        CHECK (category IN ('cow', 'buffalo', 'goat', 'sheep', 'camel', 'other')),
    breed TEXT,
    gender TEXT NOT NULL 
        CHECK (gender IN ('male', 'female')),
    age_months INTEGER NOT NULL,
    weight_kg REAL NOT NULL,
    price REAL NOT NULL,
    description TEXT,
    health_status TEXT DEFAULT 'healthy',
    is_available INTEGER DEFAULT 1 CHECK (is_available IN (0, 1)),
    upload_date TEXT DEFAULT (datetime('now', 'localtime')),
    image_url TEXT,
    FOREIGN KEY (seller_id) 
        REFERENCES SELLER(seller_id) ON DELETE CASCADE
);

-- ORDERS Table (removed delivery_address)
CREATE TABLE ORDERS (
    order_id INTEGER PRIMARY KEY AUTOINCREMENT,
    buyer_id INTEGER NOT NULL,
    seller_id INTEGER NOT NULL,
    order_date TEXT DEFAULT (datetime('now', 'localtime')),
    total_amount REAL NOT NULL,
    order_status TEXT DEFAULT 'pending' 
        CHECK (order_status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
    FOREIGN KEY (buyer_id) 
        REFERENCES BUYER(buyer_id) ON DELETE CASCADE,
    FOREIGN KEY (seller_id) 
        REFERENCES SELLER(seller_id) ON DELETE CASCADE
);

-- ORDER_ITEMS Table
CREATE TABLE ORDER_ITEMS (
    order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    animal_id INTEGER NOT NULL,
    price_at_purchase REAL NOT NULL,
    FOREIGN KEY (order_id) 
        REFERENCES ORDERS(order_id) ON DELETE CASCADE,
    FOREIGN KEY (animal_id) 
        REFERENCES ANIMAL(animal_id) ON DELETE CASCADE
);

-- PAYMENT Table
CREATE TABLE PAYMENT (
    payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    payment_method TEXT NOT NULL 
        CHECK (payment_method IN ('card', 'bank_transfer', 'cash_on_delivery', 'wallet')),
    payment_status TEXT DEFAULT 'pending' 
        CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
    payment_date TEXT DEFAULT (datetime('now', 'localtime')),
    amount REAL NOT NULL,
    FOREIGN KEY (order_id) 
        REFERENCES ORDERS(order_id) ON DELETE CASCADE
);

-- DELIVERY Table (now stores delivery_address)
CREATE TABLE DELIVERY (
    delivery_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    delivery_date TEXT,
    delivery_status TEXT DEFAULT 'pending' 
        CHECK (delivery_status IN ('pending', 'in_transit', 'delivered', 'failed')),
    delivery_address TEXT NOT NULL,
    tracking_info TEXT,
    FOREIGN KEY (order_id) 
        REFERENCES ORDERS(order_id) ON DELETE CASCADE
);

-- REVIEW Table
CREATE TABLE REVIEW (
    review_id INTEGER PRIMARY KEY AUTOINCREMENT,
    buyer_id INTEGER NOT NULL,
    seller_id INTEGER NOT NULL,
    order_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    review_date TEXT DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (buyer_id) 
        REFERENCES BUYER(buyer_id) ON DELETE CASCADE,
    FOREIGN KEY (seller_id) 
        REFERENCES SELLER(seller_id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) 
        REFERENCES ORDERS(order_id) ON DELETE CASCADE
); 

-- CART Table
CREATE TABLE CART (
    cart_id INTEGER PRIMARY KEY AUTOINCREMENT,
    buyer_id INTEGER NOT NULL,
    animal_id INTEGER NOT NULL,
    date_added TEXT DEFAULT (datetime('now', 'localtime')),
    UNIQUE(buyer_id, animal_id), 
    FOREIGN KEY (buyer_id) REFERENCES BUYER(buyer_id) ON DELETE CASCADE,
    FOREIGN KEY (animal_id) REFERENCES ANIMAL(animal_id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_cart_buyer ON CART(buyer_id);
CREATE INDEX IF NOT EXISTS idx_cart_animal ON CART(animal_id);
CREATE INDEX IF NOT EXISTS idx_animal_seller ON ANIMAL(seller_id);
CREATE INDEX IF NOT EXISTS idx_animal_category ON ANIMAL(category);
CREATE INDEX IF NOT EXISTS idx_animal_available ON ANIMAL(is_available);
CREATE INDEX IF NOT EXISTS idx_animal_gender ON ANIMAL(gender);
CREATE INDEX IF NOT EXISTS idx_order_buyer ON ORDERS(buyer_id);
CREATE INDEX IF NOT EXISTS idx_order_seller ON ORDERS(seller_id);
CREATE INDEX IF NOT EXISTS idx_order_status ON ORDERS(order_status);
CREATE INDEX IF NOT EXISTS idx_review_seller ON REVIEW(seller_id);
CREATE INDEX IF NOT EXISTS idx_payment_order ON PAYMENT(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_order ON DELIVERY(order_id);