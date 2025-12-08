# backend/app/models/seller.py

from ..db.sqlite_utils import get_db_connection
from typing import Optional, Dict, List

def get_seller_orders(seller_id: int) -> List[Dict]:
    """Fetches all orders received by this seller, including animal and buyer details."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        # Query: Uses multiple joins to get order, item, and buyer details
        cursor.execute("""
            SELECT 
                o.order_id, o.order_date, o.total_amount, o.order_status, 
                a.animal_type, a.breed, a.price as item_price,
                b.full_name as buyer_name, b.phone_number as buyer_phone, b.address as buyer_address
            FROM ORDERS o
            JOIN ORDER_ITEMS oi ON o.order_id = oi.order_id
            JOIN ANIMAL a ON oi.animal_id = a.animal_id
            JOIN BUYER b ON o.buyer_id = b.buyer_id
            WHERE o.seller_id = ?
            ORDER BY o.order_date DESC
        """, (seller_id,))
        orders = cursor.fetchall()
        return [dict(row) for row in orders]
    finally:
        conn.close()

def update_order_status(order_id: int, new_status: str) -> bool:
    """Updates the order_status in the ORDERS table."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE ORDERS
            SET order_status = ?
            WHERE order_id = ?
        """, (new_status, order_id))
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()
# backend/app/models/seller.py

# backend/app/models/seller.py (CLEANED UP)

def update_order_status(order_id: int, new_status: str) -> bool:
    """Updates the order_status in the ORDERS table and handles relisting if cancelled."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # 1. Update the Order Status
        cursor.execute("""
            UPDATE ORDERS
            SET order_status = ?
            WHERE order_id = ?
        """, (new_status, order_id))
        
        # 2. IMPORTANT: ONLY relist if cancelled. The trigger handles setting is_available=0 on sale.
        if new_status == 'cancelled':
            cursor.execute("""
                UPDATE ANIMAL
                SET is_available = 1 -- Relist the animal
                WHERE animal_id = (
                    SELECT animal_id FROM ORDER_ITEMS WHERE order_id = ? LIMIT 1
                )
            """, (order_id,))
            
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()
# backend/app/models/seller.py (Add this new function)

def get_seller_rating_metrics(seller_id: int) -> Dict:
    """Calculates the average rating and total review count for a seller."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                CAST(AVG(rating) AS REAL) AS average_rating, 
                COUNT(review_id) AS review_count
            FROM REVIEW
            WHERE seller_id = ?
        """, (seller_id,))
        
        metrics = cursor.fetchone()
        
        # Handle case where seller has no reviews (AVG returns None)
        return {
            "average_rating": round(metrics["average_rating"] or 0, 1),
            "review_count": metrics["review_count"] or 0
        }
    finally:
        conn.close()
# backend/app/models/seller.py

def get_seller_reviews(seller_id: int) -> List[Dict]:
    """Fetches all detailed reviews for a seller."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                r.review_id,
                r.rating, 
                r.comment, 
                r.review_date,
                b.full_name as buyer_name,
                -- Combine multiple items into one string if an order had a cart
                GROUP_CONCAT(a.animal_type || ' (' || a.breed || ')', ', ') as items_bought
            FROM REVIEW r
            JOIN BUYER b ON r.buyer_id = b.buyer_id
            JOIN ORDERS o ON r.order_id = o.order_id
            JOIN ORDER_ITEMS oi ON o.order_id = oi.order_id
            JOIN ANIMAL a ON oi.animal_id = a.animal_id
            WHERE r.seller_id = ?
            GROUP BY r.review_id
            ORDER BY r.review_date DESC
        """, (seller_id,))
        
        reviews = cursor.fetchall()
        return [dict(row) for row in reviews]
    finally:
        conn.close()