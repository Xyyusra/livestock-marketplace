# backend/app/db/create_triggers_views.py
import sqlite3
import os

def create_triggers_and_views():
    """Creates all database triggers and views for the livestock marketplace."""
    
    db_path = os.path.join(os.path.dirname(__file__), '..', '..', 'livestock_marketplace.db')
    
    # Check if database exists
    if not os.path.exists(db_path):
        print(f"Database not found at: {db_path}")
        print("Please run your schema creation script first!")
        return False
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Check if tables exist
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='ORDER_ITEMS'")
        if not cursor.fetchone():
            print("Tables don't exist yet. Please run your schema creation script first!")
            print("Run: python app/db/init_db.py (or whatever your schema file is)")
            return False
        
        print("✓ Database and tables found")
        
        # ============================================================
        # Drop existing trigger from schema (we'll recreate it properly)
        # ============================================================
        cursor.execute("DROP TRIGGER IF EXISTS update_animal_status_after_order")
        print("✓ Dropped old trigger 'update_animal_status_after_order'")
        
        # ============================================================
        # TRIGGER 1: Automatically mark animal as unavailable when ordered
        # ============================================================
        cursor.execute("""
        CREATE TRIGGER IF NOT EXISTS trg_mark_animal_unavailable
        AFTER INSERT ON ORDER_ITEMS
        BEGIN
            UPDATE ANIMAL
            SET is_available = 0
            WHERE animal_id = NEW.animal_id;
        END;
        """)
        print("✓ Trigger 'trg_mark_animal_unavailable' created")
        
        # ============================================================
        # TRIGGER 2: Update seller's total revenue when order is placed
        # ============================================================
        # First, check if total_revenue column exists, if not add it
        cursor.execute("PRAGMA table_info(SELLER)")
        columns = [col[1] for col in cursor.fetchall()]
        
        if 'total_revenue' not in columns:
            cursor.execute("ALTER TABLE SELLER ADD COLUMN total_revenue REAL DEFAULT 0")
            print("Added 'total_revenue' column to SELLER table")
        
        cursor.execute("""
        CREATE TRIGGER IF NOT EXISTS trg_update_seller_revenue
        AFTER INSERT ON ORDERS
        WHEN NEW.order_status = 'confirmed'
        BEGIN
            UPDATE SELLER
            SET total_revenue = IFNULL(total_revenue, 0) + NEW.total_amount
            WHERE seller_id = NEW.seller_id;
        END;
        """)
        print("Trigger 'trg_update_seller_revenue' created")
        
        # ============================================================
        # TRIGGER 3: Relist animal when order is cancelled
        # ============================================================
        cursor.execute("""
        CREATE TRIGGER IF NOT EXISTS trg_relist_animal_on_cancel
        AFTER UPDATE ON ORDERS
        WHEN NEW.order_status = 'cancelled' AND OLD.order_status != 'cancelled'
        BEGIN
            UPDATE ANIMAL
            SET is_available = 1
            WHERE animal_id IN (
                SELECT animal_id FROM ORDER_ITEMS WHERE order_id = NEW.order_id
            );
        END;
        """)
        print("Trigger 'trg_relist_animal_on_cancel' created")
        
        # ============================================================
        # TRIGGER 4: Prevent duplicate reviews for same order
        # ============================================================
        cursor.execute("""
        CREATE TRIGGER IF NOT EXISTS trg_prevent_duplicate_review
        BEFORE INSERT ON REVIEW
        BEGIN
            SELECT CASE
                WHEN EXISTS (
                    SELECT 1 FROM REVIEW 
                    WHERE order_id = NEW.order_id AND buyer_id = NEW.buyer_id
                )
                THEN RAISE(ABORT, 'Review already exists for this order')
            END;
        END;
        """)
        print("Trigger 'trg_prevent_duplicate_review' created")
        
        # ============================================================
        # VIEW 1: Available Animals (for marketplace listing)
        # ============================================================
        cursor.execute("DROP VIEW IF EXISTS vw_available_animals")
        cursor.execute("""
        CREATE VIEW vw_available_animals AS
        SELECT 
            a.animal_id,
            a.seller_id,
            a.category,
            a.animal_type,
            a.breed,
            a.age_months,
            a.weight_kg,
            a.price,
            a.image_url,
            a.description,
            a.health_status,
            a.upload_date,
            s.full_name AS seller_name,
            s.phone_number AS seller_phone,
            IFNULL(CAST(AVG(r.rating) AS REAL), 0) AS seller_avg_rating,
            COUNT(r.review_id) AS seller_review_count
        FROM ANIMAL a
        JOIN SELLER s ON a.seller_id = s.seller_id
        LEFT JOIN REVIEW r ON s.seller_id = r.seller_id
        WHERE a.is_available = 1
        GROUP BY a.animal_id;
        """)
        print("View 'vw_available_animals' created")
        
        # ============================================================
        # VIEW 2: Buyer Order Summary (for order history)
        # ============================================================
        cursor.execute("DROP VIEW IF EXISTS vw_buyer_order_summary")
        cursor.execute("""
        CREATE VIEW vw_buyer_order_summary AS
        SELECT 
            o.order_id,
            o.buyer_id,
            o.seller_id,
            o.total_amount,
            o.order_status,
            o.order_date,
            o.delivery_address,
            GROUP_CONCAT(a.animal_type || ' (' || a.breed || ')', ', ') AS items,
            s.full_name AS seller_name,
            s.phone_number AS seller_phone,
            p.payment_method,
            p.payment_status
        FROM ORDERS o
        JOIN ORDER_ITEMS oi ON o.order_id = oi.order_id
        JOIN ANIMAL a ON a.animal_id = oi.animal_id
        JOIN SELLER s ON s.seller_id = o.seller_id
        LEFT JOIN PAYMENT p ON p.order_id = o.order_id
        GROUP BY o.order_id;
        """)
        print("View 'vw_buyer_order_summary' created")
        
        # ============================================================
        # VIEW 3: Seller Dashboard Stats
        # ============================================================
        cursor.execute("DROP VIEW IF EXISTS vw_seller_stats")
        cursor.execute("""
        CREATE VIEW vw_seller_stats AS
        SELECT 
            s.seller_id,
            s.full_name,
            COUNT(DISTINCT o.order_id) AS total_orders,
            IFNULL(SUM(o.total_amount), 0) AS total_revenue,
            COUNT(DISTINCT CASE WHEN o.order_status = 'pending' THEN o.order_id END) AS pending_orders,
            COUNT(DISTINCT a.animal_id) AS active_listings,
            IFNULL(CAST(AVG(r.rating) AS REAL), 0) AS average_rating,
            COUNT(r.review_id) AS total_reviews
        FROM SELLER s
        LEFT JOIN ORDERS o ON s.seller_id = o.seller_id
        LEFT JOIN ANIMAL a ON s.seller_id = a.seller_id AND a.is_available = 1
        LEFT JOIN REVIEW r ON s.seller_id = r.seller_id
        GROUP BY s.seller_id;
        """)
        print("View 'vw_seller_stats' created")
        
        conn.commit()
        print("\nAll triggers and views created successfully!")
        return True
        
    except sqlite3.Error as e:
        print(f"Error creating triggers/views: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

if __name__ == "__main__":
    create_triggers_and_views()