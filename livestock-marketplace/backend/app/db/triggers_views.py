# backend/app/db/create_triggers_views.py
import sqlite3
import os

def create_triggers_and_views():
    """Creates all database triggers and views for the livestock marketplace."""
    
    db_path = os.path.join(os.path.dirname(__file__), '..', '..', 'livestock_marketplace.db')
    
    if not os.path.exists(db_path):
        print(f"Database not found at: {db_path}")
        print("Please run your schema creation script first!")
        return False
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='ORDER_ITEMS'")
        if not cursor.fetchone():
            print("Tables don't exist yet. Please run your schema creation script first!")
            return False
        
        print("✓ Database and tables found")
        
        # Drop old triggers
        cursor.execute("DROP TRIGGER IF EXISTS update_animal_status_after_order")
        cursor.execute("DROP TRIGGER IF EXISTS trg_create_delivery_record")
        cursor.execute("DROP TRIGGER IF EXISTS trg_update_delivery_status")
        cursor.execute("DROP TRIGGER IF EXISTS trg_mark_animal_unavailable")
        cursor.execute("DROP TRIGGER IF EXISTS trg_update_seller_revenue")
        cursor.execute("DROP TRIGGER IF EXISTS trg_relist_animal_on_cancel")
        cursor.execute("DROP TRIGGER IF EXISTS trg_prevent_duplicate_review")
        cursor.execute("DROP TRIGGER IF EXISTS trg_sync_delivery_status")
        print("✓ Dropped old triggers")
        
        # ============================================================
        # TRIGGER 1: Mark animal unavailable when ordered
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
        # TRIGGER 2: Update seller revenue
        # ============================================================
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
        print("✓ Trigger 'trg_update_seller_revenue' created")
        
        # ============================================================
        # TRIGGER 3: Relist animal when order cancelled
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
        print("✓ Trigger 'trg_relist_animal_on_cancel' created")
        
        # ============================================================
        # TRIGGER 4: Prevent duplicate reviews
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
        print("✓ Trigger 'trg_prevent_duplicate_review' created")
        
        # ============================================================
        # TRIGGER 5: Create delivery record when order placed
        # Note: delivery_address must be provided when creating DELIVERY
        # ============================================================
        cursor.execute("""
        CREATE TRIGGER IF NOT EXISTS trg_create_delivery_record
        AFTER INSERT ON ORDERS
        BEGIN
            INSERT INTO DELIVERY (order_id, delivery_status, delivery_address)
            VALUES (NEW.order_id, 'pending', 'Address to be confirmed');
        END;
        """)
        print("✓ Trigger 'trg_create_delivery_record' created")
        
        # ============================================================
        # TRIGGER 6: Sync delivery status with order status
        # ============================================================
        cursor.execute("""
        CREATE TRIGGER IF NOT EXISTS trg_sync_delivery_status
        AFTER UPDATE OF order_status ON ORDERS
        BEGIN
            UPDATE DELIVERY
            SET delivery_status = CASE
                WHEN NEW.order_status = 'confirmed' THEN 'pending'
                WHEN NEW.order_status = 'processing' THEN 'pending'
                WHEN NEW.order_status = 'shipped' THEN 'in_transit'
                WHEN NEW.order_status = 'delivered' THEN 'delivered'
                WHEN NEW.order_status = 'cancelled' THEN 'failed'
                ELSE delivery_status
            END,
            delivery_date = CASE
                WHEN NEW.order_status = 'delivered' THEN datetime('now', 'localtime')
                ELSE delivery_date
            END,
            tracking_info = CASE
                WHEN NEW.order_status = 'shipped' AND tracking_info IS NULL 
                THEN 'TRK-MAN-' || substr('0000' || NEW.order_id, -4)
                ELSE tracking_info
            END
            WHERE order_id = NEW.order_id;
        END;
        """)
        print("✓ Trigger 'trg_sync_delivery_status' created")
        
        # ============================================================
        # VIEWS
        # ============================================================
        cursor.execute("DROP VIEW IF EXISTS vw_available_animals")
        cursor.execute("""
        CREATE VIEW vw_available_animals AS
        SELECT 
            a.animal_id,
            a.seller_id,
            a.category,
            a.breed,
            a.gender,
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
        print("✓ View 'vw_available_animals' created")
        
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
            GROUP_CONCAT(a.category || ' (' || a.breed || ')', ', ') AS items,
            s.full_name AS seller_name,
            s.phone_number AS seller_phone,
            p.payment_method,
            p.payment_status,
            d.delivery_status,
            d.delivery_address,
            d.tracking_info
        FROM ORDERS o
        JOIN ORDER_ITEMS oi ON o.order_id = oi.order_id
        JOIN ANIMAL a ON a.animal_id = oi.animal_id
        JOIN SELLER s ON s.seller_id = o.seller_id
        LEFT JOIN PAYMENT p ON p.order_id = o.order_id
        LEFT JOIN DELIVERY d ON d.order_id = o.order_id
        GROUP BY o.order_id;
        """)
        print("✓ View 'vw_buyer_order_summary' created")
        
        cursor.execute("DROP VIEW IF EXISTS vw_seller_stats")
        cursor.execute("""
        CREATE VIEW vw_seller_stats AS
        SELECT 
            s.seller_id,
            s.full_name,
            COUNT(DISTINCT o.order_id) AS total_orders,
            IFNULL(s.total_revenue, 0) AS total_revenue,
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
        print("✓ View 'vw_seller_stats' created")
        
        cursor.execute("DROP VIEW IF EXISTS vw_order_delivery_details")
        cursor.execute("""
        CREATE VIEW vw_order_delivery_details AS
        SELECT 
            o.order_id,
            o.buyer_id,
            o.seller_id,
            o.order_status,
            o.order_date,
            o.total_amount,
            d.delivery_id,
            d.delivery_status,
            d.delivery_date,
            d.delivery_address,
            d.tracking_info,
            b.full_name as buyer_name,
            b.phone_number as buyer_phone,
            s.full_name as seller_name,
            s.phone_number as seller_phone
        FROM ORDERS o
        JOIN DELIVERY d ON o.order_id = d.order_id
        JOIN BUYER b ON o.buyer_id = b.buyer_id
        JOIN SELLER s ON o.seller_id = s.seller_id;
        """)
        print("✓ View 'vw_order_delivery_details' created")
        
        conn.commit()
        print("\nAll triggers and views created successfully!")
        print("\nSummary:")
        print("   - 6 Triggers created")
        print("   - 4 Views created")
        print("   - BID table removed")
        print("   - animal_type field removed from ANIMAL table")
        print("   - gender field added to ANIMAL table")
        print("   - delivery_address moved from ORDERS to DELIVERY table")
        return True
        
    except sqlite3.Error as e:
        print(f"Error creating triggers/views: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

if __name__ == "__main__":
    create_triggers_and_views()