# backend/app/models/seller.py

from ..db.sqlite_utils import get_db_connection
from typing import Optional, Dict, List

def get_seller_orders(seller_id: int) -> List[Dict]:
    """Fetches all orders received by this seller, including animal and buyer details."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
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
    """
    Updates the order_status in the ORDERS table.
    The trg_relist_animal_on_cancel trigger will automatically relist animals if cancelled.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Update the Order Status - trigger handles relisting automatically
        cursor.execute("""
            UPDATE ORDERS
            SET order_status = ?
            WHERE order_id = ?
        """, (new_status, order_id))
        
        conn.commit()
        
        if cursor.rowcount > 0:
            if new_status == 'cancelled':
                print(f"Order {order_id} cancelled - trigger will relist animals automatically")
            return True
        return False
    except Exception as e:
        print(f"Error updating order status: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

def get_seller_rating_metrics(seller_id: int) -> Dict:
    """
    Calculates the average rating and total review count for a seller.
    Can use vw_seller_stats view for consistency.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Try using the view first
        cursor.execute("""
            SELECT 
                average_rating, 
                total_reviews as review_count
            FROM vw_seller_stats
            WHERE seller_id = ?
        """, (seller_id,))
        
        metrics = cursor.fetchone()
        
        if metrics:
            return {
                "average_rating": round(metrics["average_rating"] or 0, 1),
                "review_count": metrics["review_count"] or 0
            }
        else:
            # Fallback to direct calculation if view doesn't have data yet
            cursor.execute("""
                SELECT 
                    CAST(AVG(rating) AS REAL) AS average_rating, 
                    COUNT(review_id) AS review_count
                FROM REVIEW
                WHERE seller_id = ?
            """, (seller_id,))
            
            direct_metrics = cursor.fetchone()
            return {
                "average_rating": round(direct_metrics["average_rating"] or 0, 1),
                "review_count": direct_metrics["review_count"] or 0
            }
    finally:
        conn.close()

def get_seller_reviews(seller_id: int) -> List[Dict]:
    """Fetches all detailed reviews for a seller with items bought."""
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

def get_seller_stats(seller_id: int) -> Dict:
    """
    Fetches comprehensive seller statistics using the vw_seller_stats view.
    Falls back to manual calculation if view is not available.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Try using the view first
        cursor.execute("""
            SELECT 
                seller_id,
                full_name,
                total_orders,
                total_revenue,
                pending_orders,
                active_listings,
                average_rating,
                total_reviews
            FROM vw_seller_stats
            WHERE seller_id = ?
        """, (seller_id,))
        
        stats = cursor.fetchone()
        
        if stats:
            return dict(stats)
        else:
            # Fallback: Calculate manually if view doesn't exist or has no data
            cursor.execute("""
                SELECT 
                    COUNT(DISTINCT o.order_id) as total_orders,
                    IFNULL(SUM(o.total_amount), 0) as total_revenue,
                    COUNT(DISTINCT CASE WHEN o.order_status = 'pending' THEN o.order_id END) as pending_orders
                FROM ORDERS o
                WHERE o.seller_id = ?
            """, (seller_id,))
            order_stats = cursor.fetchone()
            
            cursor.execute("""
                SELECT COUNT(*) as active_listings
                FROM ANIMAL
                WHERE seller_id = ? AND is_available = 1
            """, (seller_id,))
            listing_stats = cursor.fetchone()
            
            cursor.execute("""
                SELECT 
                    CAST(AVG(rating) AS REAL) as average_rating,
                    COUNT(review_id) as total_reviews
                FROM REVIEW
                WHERE seller_id = ?
            """, (seller_id,))
            review_stats = cursor.fetchone()
            
            return {
                "seller_id": seller_id,
                "full_name": "",
                "total_orders": order_stats["total_orders"] or 0,
                "total_revenue": order_stats["total_revenue"] or 0,
                "pending_orders": order_stats["pending_orders"] or 0,
                "active_listings": listing_stats["active_listings"] or 0,
                "average_rating": round(review_stats["average_rating"] or 0, 1),
                "total_reviews": review_stats["total_reviews"] or 0
            }
    finally:
        conn.close()

def get_seller_revenue_history(seller_id: int, months: int = 6) -> List[Dict]:
    """
    Gets monthly revenue history for charts/analytics.
    Returns data for the last N months.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                strftime('%Y-%m', order_date) as month,
                COUNT(order_id) as orders_count,
                SUM(total_amount) as revenue
            FROM ORDERS
            WHERE seller_id = ? 
                AND order_status IN ('confirmed', 'processing', 'shipped', 'delivered')
                AND order_date >= date('now', '-' || ? || ' months')
            GROUP BY month
            ORDER BY month DESC
        """, (seller_id, months))
        
        history = cursor.fetchall()
        return [dict(row) for row in history]
    finally:
        conn.close()

# backend/app/models/seller.py (add this function)

def get_seller_active_listings(seller_id: int) -> List[Dict]:
    """Fetches all ACTIVE listings for the seller."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                animal_id, animal_type, breed, age_months, weight_kg, price, image_url, description
            FROM ANIMAL
            WHERE seller_id = ? AND is_available = 1 -- KEY CHANGE: Filter for available items
            ORDER BY animal_id DESC
        """, (seller_id,))
        
        listings = cursor.fetchall()
        return [dict(row) for row in listings]
    finally:
        conn.close()