# backend/app/models/seller.py

from ..db.sqlite_utils import get_db_connection
from typing import Optional, Dict, List

def get_seller_orders(seller_id: int) -> List[Dict]:
    """Fetches all orders with delivery info."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                o.order_id, o.order_date, o.total_amount, o.order_status, 
                a.animal_type, a.breed, a.price as item_price,
                b.full_name as buyer_name, b.phone_number as buyer_phone, b.address as buyer_address,
                d.delivery_status, d.tracking_info, d.delivery_date
            FROM ORDERS o
            JOIN ORDER_ITEMS oi ON o.order_id = oi.order_id
            JOIN ANIMAL a ON oi.animal_id = a.animal_id
            JOIN BUYER b ON o.buyer_id = b.buyer_id
            LEFT JOIN DELIVERY d ON o.order_id = d.order_id
            WHERE o.seller_id = ?
            ORDER BY o.order_date DESC
        """, (seller_id,))
        orders = cursor.fetchall()
        return [dict(row) for row in orders]
    finally:
        conn.close()

def update_order_status(order_id: int, new_status: str) -> bool:
    """
    Updates order status. The trg_sync_delivery_status trigger 
    automatically updates the corresponding delivery record.
    
    Status mapping:
    - confirmed/processing -> delivery: pending
    - shipped -> delivery: in_transit (auto-generates tracking)
    - delivered -> delivery: delivered (sets delivery_date)
    - cancelled -> delivery: failed
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # Update order status - trigger handles delivery sync automatically
        cursor.execute("""
            UPDATE ORDERS
            SET order_status = ?
            WHERE order_id = ?
        """, (new_status, order_id))
        
        conn.commit()
        
        if cursor.rowcount > 0:
            print(f"✅ Order {order_id} status updated to {new_status}")
            if new_status == 'cancelled':
                print("   → Trigger relists animals automatically")
                print("   → Delivery marked as 'failed'")
            elif new_status == 'shipped':
                print("   → Delivery marked as 'in_transit'")
                print("   → Tracking number auto-generated")
            elif new_status == 'delivered':
                print("   → Delivery marked as 'delivered'")
                print("   → Delivery date recorded")
            return True
        return False
    except Exception as e:
        print(f"❌ Error updating order status: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

def get_seller_rating_metrics(seller_id: int) -> Dict:
    """Gets seller rating metrics from view."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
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
    """Fetches seller statistics using vw_seller_stats view."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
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
            # Fallback calculation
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
    """Gets monthly revenue history for charts."""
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
        
def get_seller_delivery_overview(seller_id: int) -> Dict:
    """
    NEW: Get delivery statistics for seller dashboard.
    Shows how many deliveries are in each status.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                COUNT(CASE WHEN d.delivery_status = 'pending' THEN 1 END) AS pending_deliveries,
                COUNT(CASE WHEN d.delivery_status = 'in_transit' THEN 1 END) AS in_transit,
                COUNT(CASE WHEN d.delivery_status = 'delivered' THEN 1 END) AS delivered,
                COUNT(CASE WHEN d.delivery_status = 'failed' THEN 1 END) AS failed
            FROM DELIVERY d
            JOIN ORDERS o ON d.order_id = o.order_id
            WHERE o.seller_id = ?
        """, (seller_id,))

        stats = cursor.fetchone()
        return dict(stats) if stats else {
            "pending_deliveries": 0,
            "in_transit": 0,
            "delivered": 0,
            "failed": 0
        }
    finally:
        conn.close()


# backend/app/models/seller.py
def get_seller_active_listings(seller_id: int) -> List[Dict]:
    """Fetches all ACTIVE listings for the seller."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                animal_id,
                animal_type,
                breed,
                age_months,
                weight_kg,
                price,
                image_url,
                description
            FROM ANIMAL
            WHERE seller_id = ? AND is_available = 1
            ORDER BY animal_id DESC
        """, (seller_id,))

        listings = cursor.fetchall()
        return [dict(row) for row in listings]
    finally:
        conn.close()
