# backend/app/models/buyer.py

from ..db.sqlite_utils import get_db_connection
from typing import Optional, Dict, List

# backend/app/models/buyer.py (Inside get_buyer_orders)

def get_buyer_orders(buyer_id: int) -> List[Dict]:
    """Fetches all orders placed by a specific buyer with animal and seller details."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                o.order_id,
                o.total_amount,
                o.order_status,
                o.order_date,
                a.animal_type,
                a.breed,
                a.category,
                a.animal_id,
                s.full_name as seller_name,
                s.phone_number as seller_phone,
                s.seller_id AS seller_id  -- <--- FIX: ADDED seller_id
            FROM ORDERS o
            JOIN ORDER_ITEMS oi ON o.order_id = oi.order_id
            JOIN ANIMAL a ON oi.animal_id = a.animal_id
            JOIN SELLER s ON o.seller_id = s.seller_id
            WHERE o.buyer_id = ?
            ORDER BY o.order_date DESC
            LIMIT 10
        """, (buyer_id,))
        orders = cursor.fetchall()
        return [dict(row) for row in orders]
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
        
        # Active chats count (placeholder - requires CHAT table implementation)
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
    Gets recommended animals for a buyer based on:
    - Available animals
    - Popular categories
    - Price range similar to previous purchases
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Get buyer's average purchase price for better recommendations
        cursor.execute("""
            SELECT AVG(total_amount) as avg_price
            FROM ORDERS
            WHERE buyer_id = ?
        """, (buyer_id,))
        avg_result = cursor.fetchone()
        avg_price = avg_result["avg_price"] if avg_result and avg_result["avg_price"] else 100000
        
        # Fetch available animals within reasonable price range
        cursor.execute("""
            SELECT 
                animal_id,
                seller_id,
                category,
                animal_type,
                breed,
                age_months,
                weight_kg,
                price,
                image_url
            FROM ANIMAL
            WHERE is_available = 1
            AND price BETWEEN ? AND ?
            ORDER BY RANDOM()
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
        
        # Check if CART table exists
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name='CART'
        """)
        
        if not cursor.fetchone():
            # Cart table doesn't exist, return empty list
            return []
        
        cursor.execute("""
            SELECT 
                c.cart_id,
                c.animal_id,
                a.animal_type,
                a.breed,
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
    If cart has items from different seller, returns error.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Check if animal is available
        cursor.execute("""
            SELECT is_available, seller_id FROM ANIMAL WHERE animal_id = ?
        """, (animal_id,))
        animal = cursor.fetchone()
        
        if not animal or not animal["is_available"]:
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

def checkout_cart(buyer_id: int, delivery_address: str, payment_method: str) -> Dict:
    """
    Processes checkout for all items in cart from the same seller.
    Creates a single order with multiple ORDER_ITEMS.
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
        
        # Verify all items are from same seller
        seller_ids = set(item["seller_id"] for item in cart_items)
        if len(seller_ids) > 1:
            return {"success": False, "error": "Cart contains items from multiple sellers"}
        
        seller_id = cart_items[0]["seller_id"]
        total_amount = sum(item["price"] for item in cart_items)
        
        # Create order
        cursor.execute("""
            INSERT INTO ORDERS (buyer_id, seller_id, total_amount, order_status, delivery_address)
            VALUES (?, ?, ?, 'confirmed', ?)
        """, (buyer_id, seller_id, total_amount, delivery_address))
        order_id = cursor.lastrowid
        
        # Add order items
        for item in cart_items:
            cursor.execute("""
                INSERT INTO ORDER_ITEMS (order_id, animal_id, price_at_purchase)
                VALUES (?, ?, ?)
            """, (order_id, item["animal_id"], item["price"]))
            
            # Mark animal as unavailable
            cursor.execute("""
                UPDATE ANIMAL SET is_available = 0 WHERE animal_id = ?
            """, (item["animal_id"],))
        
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
    """Inserts a new review into the REVIEW table."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # 1. Verification: Check if the order is 'delivered' and belongs to the buyer
        cursor.execute("""
            SELECT order_status, seller_id FROM ORDERS 
            WHERE order_id = ? AND buyer_id = ?
        """, (order_id, buyer_id))
        order_info = cursor.fetchone()
        
        if not order_info or order_info['order_status'] != 'delivered' or order_info['seller_id'] != seller_id:
            # Check for order existence, delivered status, and correct seller link
            print("Review failed: Order not delivered, or buyer/seller mismatch.")
            return False 

        # 2. Insert Review
        cursor.execute("""
            INSERT INTO REVIEW (buyer_id, seller_id, order_id, rating, comment)
            VALUES (?, ?, ?, ?, ?)
        """, (buyer_id, seller_id, order_id, rating, comment))
        
        conn.commit()
        return cursor.lastrowid is not None
        
    except Exception as e:
        print(f"Error submitting review: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()