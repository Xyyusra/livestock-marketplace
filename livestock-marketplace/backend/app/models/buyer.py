# backend/app/models/buyer.py

from ..db.sqlite_utils import get_db_connection
from typing import Optional, Dict, List

# backend/app/models/buyer.py

def get_buyer_orders(buyer_id: int) -> List[Dict]:
    """
    Fetches all orders, explicitly joining ORDER_ITEMS and ANIMAL tables 
    to include necessary data (seller_id, category, breed) for the ReviewPage.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Fixed query - removed typo 'acategory' -> 'category'
        cursor.execute("""
            WITH OrderItemDetails AS (
                SELECT
                    oi.order_id,
                    GROUP_CONCAT(a.category || ' (' || a.breed || ')', ', ') AS items_list,
                    -- Get the details of the FIRST animal for review link display:
                    MIN(a.category) AS category,
                    MIN(a.breed) AS breed,
                    MIN(a.animal_id) AS animal_id
                FROM ORDER_ITEMS oi
                JOIN ANIMAL a ON oi.animal_id = a.animal_id
                GROUP BY oi.order_id
            )
            SELECT 
                o.order_id, 
                o.buyer_id, 
                o.seller_id, 
                o.total_amount, 
                o.order_status, 
                o.order_date,
                s.full_name AS seller_name, 
                p.payment_method, 
                p.payment_status,
                d.delivery_status,
                d.delivery_address,
                d.tracking_info,
                oid.items_list AS items,
                oid.category,  -- Fixed: was 'acategory'
                oid.breed,
                oid.animal_id
            FROM ORDERS o
            JOIN SELLER s ON o.seller_id = s.seller_id
            LEFT JOIN PAYMENT p ON o.order_id = p.order_id
            LEFT JOIN DELIVERY d ON o.order_id = d.order_id
            JOIN OrderItemDetails oid ON o.order_id = oid.order_id
            WHERE o.buyer_id = ?
            ORDER BY o.order_date DESC
        """, (buyer_id,))
        
        orders = cursor.fetchall()
        result = [dict(row) for row in orders]
        
        # Debug print
        print(f"Found {len(result)} orders for buyer_id={buyer_id}")
        if result:
            print(f"   Sample order: {result[0]}")
        
        return result
        
    except Exception as e:
        print(f"Error fetching buyer orders: {e}")
        return []
    finally:
        conn.close()
        
def get_buyer_stats(buyer_id: int) -> Dict:
    """Calculates statistics for a buyer's account."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Total orders and spending
        cursor.execute("""
            SELECT 
                COUNT(order_id) as total_orders,
                SUM(total_amount) as total_spent,
                SUM(CASE WHEN order_status = 'pending' THEN 1 ELSE 0 END) as pending_orders
            FROM ORDERS 
            WHERE buyer_id = ?
        """, (buyer_id,))
        stats = cursor.fetchone()
        
        # Active chats count
        cursor.execute("""
            SELECT COUNT(DISTINCT seller_id) as active_chats
            FROM ORDERS
            WHERE buyer_id = ? AND order_status IN ('pending', 'confirmed', 'shipped')
        """, (buyer_id,))
        chats = cursor.fetchone()
        
        result = {
            "total_orders": stats["total_orders"] or 0,
            "total_spent": stats["total_spent"] or 0,
            "pending_orders": stats["pending_orders"] or 0,
            "active_chats": chats["active_chats"] or 0
        }
        
        return result
    finally:
        conn.close()

def get_recommendations(buyer_id: int, limit: int = 6) -> List[Dict]:
    """
    Gets recommended animals using vw_available_animals view.
    Based on buyer's purchase history and available animals.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Get buyer's average purchase price
        cursor.execute("""
            SELECT AVG(total_amount) as avg_price
            FROM ORDERS
            WHERE buyer_id = ?
        """, (buyer_id,))
        avg_result = cursor.fetchone()
        avg_price = avg_result["avg_price"] if avg_result and avg_result["avg_price"] else 100000
        
        # Use the view for available animals with seller ratings
        cursor.execute("""
            SELECT 
                animal_id,
                seller_id,
                category,
                breed,
                gender,
                age_months,
                weight_kg,
                price,
                image_url,
                seller_name,
                seller_avg_rating,
                seller_review_count
            FROM vw_available_animals
            WHERE price BETWEEN ? AND ?
            ORDER BY seller_avg_rating DESC, upload_date DESC
            LIMIT ?
        """, (avg_price * 0.5, avg_price * 2, limit))
        
        animals = cursor.fetchall()
        return [dict(row) for row in animals]
    finally:
        conn.close()

def get_buyer_cart(buyer_id: int) -> List[Dict]:
    """Fetches items in buyer's cart with seller information."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='CART'
        """)
        
        if not cursor.fetchone():
            return []
        
        cursor.execute("""
            SELECT 
                c.cart_id,
                c.animal_id,
                a.breed,
                a.gender,
                a.price,
                a.image_url,
                a.age_months,
                a.weight_kg,
                a.category,
                s.full_name as seller_name,
                s.seller_id,
                s.phone_number as seller_phone
            FROM CART c
            JOIN ANIMAL a ON c.animal_id = a.animal_id
            JOIN SELLER s ON a.seller_id = s.seller_id
            WHERE c.buyer_id = ? AND a.is_available = 1
        """, (buyer_id,))
        
        items = cursor.fetchall()
        return [dict(row) for row in items]
    except Exception as e:
        print(f"Cart fetch error: {e}")
        return []
    finally:
        conn.close()

def add_to_cart(buyer_id: int, animal_id: int, seller_id: int) -> Dict:
    """
    Adds an animal to buyer's cart with seller validation.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Check if animal is available using the view
        cursor.execute("""
            SELECT animal_id, seller_id 
            FROM vw_available_animals 
            WHERE animal_id = ?
        """, (animal_id,))
        animal = cursor.fetchone()
        
        if not animal:
            return {"success": False, "error": "Animal not available"}
        
        # Check if already in cart
        cursor.execute("""
            SELECT cart_id FROM CART 
            WHERE buyer_id = ? AND animal_id = ?
        """, (buyer_id, animal_id))
        
        existing = cursor.fetchone()
        if existing:
            return {"success": False, "error": "Item already in cart"}
        
        # Check if cart has items from different seller
        cursor.execute("""
            SELECT DISTINCT a.seller_id 
            FROM CART c
            JOIN ANIMAL a ON c.animal_id = a.animal_id
            WHERE c.buyer_id = ?
        """, (buyer_id,))
        
        current_seller = cursor.fetchone()
        
        if current_seller and current_seller["seller_id"] != seller_id:
            return {
                "success": False, 
                "error": "different_seller",
                "message": "Your cart contains items from a different seller. Clear cart to add items from this seller."
            }
        
        # Add to cart
        cursor.execute("""
            INSERT INTO CART (buyer_id, animal_id)
            VALUES (?, ?)
        """, (buyer_id, animal_id))
        
        conn.commit()
        return {"success": True, "cart_id": cursor.lastrowid}
    except Exception as e:
        print(f"Add to cart error: {e}")
        return {"success": False, "error": str(e)}
    finally:
        conn.close()

def remove_from_cart(buyer_id: int, animal_id: int) -> bool:
    """Removes an animal from buyer's cart."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            DELETE FROM CART 
            WHERE buyer_id = ? AND animal_id = ?
        """, (buyer_id, animal_id))
        conn.commit()
        return cursor.rowcount > 0
    except Exception as e:
        print(f"Remove from cart error: {e}")
        return False
    finally:
        conn.close()

def clear_cart(buyer_id: int) -> bool:
    """Clears all items from buyer's cart."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM CART WHERE buyer_id = ?", (buyer_id,))
        conn.commit()
        return True
    except Exception as e:
        print(f"Clear cart error: {e}")
        return False
    finally:
        conn.close()

# backend/app/models/buyer.py - Updated checkout_cart function

def checkout_cart(buyer_id: int, delivery_address: str, payment_method: str) -> Dict:
    """
    Processes checkout for all items in cart.
    
    Triggers automatically handle:
    - Setting animals as unavailable (trg_mark_animal_unavailable)
    - Updating seller revenue (trg_update_seller_revenue)
    - Creating delivery record (trg_create_delivery_record)
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Get all cart items
        cursor.execute("""
            SELECT c.animal_id, a.price, a.seller_id
            FROM CART c
            JOIN ANIMAL a ON c.animal_id = a.animal_id
            WHERE c.buyer_id = ? AND a.is_available = 1
        """, (buyer_id,))
        
        cart_items = cursor.fetchall()
        
        if not cart_items:
            return {"success": False, "error": "Cart is empty or items unavailable"}
        
        # Verify all items from same seller
        seller_ids = set(item["seller_id"] for item in cart_items)
        if len(seller_ids) > 1:
            return {"success": False, "error": "Cart contains items from multiple sellers"}
        
        seller_id = cart_items[0]["seller_id"]
        total_amount = sum(item["price"] for item in cart_items)
        
        # Create order WITHOUT delivery_address
        # TRIGGER FIRES: trg_create_delivery_record automatically creates DELIVERY record
        cursor.execute("""
            INSERT INTO ORDERS (buyer_id, seller_id, total_amount, order_status)
            VALUES (?, ?, ?, 'confirmed')
        """, (buyer_id, seller_id, total_amount))
        order_id = cursor.lastrowid
        
        # Update DELIVERY table with actual address
        # The trigger created it with placeholder, we update it here
        cursor.execute("""
            UPDATE DELIVERY
            SET delivery_address = ?
            WHERE order_id = ?
        """, (delivery_address, order_id))
        
        # Add order items (triggers fire here automatically)
        for item in cart_items:
            cursor.execute("""
                INSERT INTO ORDER_ITEMS (order_id, animal_id, price_at_purchase)
                VALUES (?, ?, ?)
            """, (order_id, item["animal_id"], item["price"]))
        
        # Create payment record
        cursor.execute("""
            INSERT INTO PAYMENT (order_id, payment_method, payment_status, amount)
            VALUES (?, ?, 'completed', ?)
        """, (order_id, payment_method, total_amount))
        
        # Clear cart
        cursor.execute("DELETE FROM CART WHERE buyer_id = ?", (buyer_id,))
        
        conn.commit()
        return {"success": True, "order_id": order_id}
        
    except Exception as e:
        conn.rollback()
        print(f"Checkout error: {e}")
        return {"success": False, "error": str(e)}
    finally:
        conn.close()
        
def submit_review(buyer_id: int, seller_id: int, order_id: int, rating: int, comment: str) -> bool:
    """
    Inserts a new review after verifying order status and ownership. 
    The trg_prevent_duplicate_review trigger automatically prevents duplicate reviews.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # 1. Verify order is delivered and belongs to buyer
        cursor.execute("""
            SELECT order_status, seller_id FROM ORDERS 
            WHERE order_id = ? AND buyer_id = ?
        """, (order_id, buyer_id))
        order_info = cursor.fetchone()
        
        if not order_info:
            print(f"Review failed for Order {order_id}: Order not found or buyer mismatch.")
            return False
            
        # Ensure seller ID fetched from DB is treated as an integer for comparison
        fetched_seller_id = int(order_info['seller_id']) 
        
        if order_info['order_status'] != 'delivered':
            print(f"Review failed for Order {order_id}: Status is not 'delivered' (Current: {order_info['order_status']}).")
            return False
            
        if fetched_seller_id != seller_id:
            print(f"Review failed for Order {order_id}: Seller ID mismatch (Expected: {seller_id}, Found: {fetched_seller_id}).")
            return False 

        # 2. Insert Review - trigger prevents duplicates
        cursor.execute("""
            INSERT INTO REVIEW (buyer_id, seller_id, order_id, rating, comment)
            VALUES (?, ?, ?, ?, ?)
        """, (buyer_id, seller_id, order_id, rating, comment))
        
        conn.commit()
        return cursor.lastrowid is not None
        
    except Exception as e:
        error_msg = str(e)
        if "UNIQUE constraint failed" in error_msg or "Review already exists" in error_msg:
            print(f"Duplicate review for Order {order_id} prevented by trigger.")
        else:
            print(f"Error submitting review for Order {order_id}: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()