# backend/app/models/delivery.py

from ..db.sqlite_utils import get_db_connection
from typing import Optional, Dict, List
from datetime import datetime

def get_order_delivery(order_id: int) -> Optional[Dict]:
    """Fetches delivery information for a specific order."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                d.delivery_id,
                d.order_id,
                d.delivery_date,
                d.delivery_status,
                d.delivery_address,
                d.tracking_info,
                o.order_status,
                o.order_date
            FROM DELIVERY d
            JOIN ORDERS o ON d.order_id = o.order_id
            WHERE d.order_id = ?
        """, (order_id,))
        delivery = cursor.fetchone()
        return dict(delivery) if delivery else None
    finally:
        conn.close()

def update_delivery_status(order_id: int, new_status: str, tracking_info: str = None) -> bool:
    """
    Updates delivery status and optionally adds tracking information.
    Valid statuses: 'pending', 'in_transit', 'delivered', 'failed'
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        if tracking_info:
            cursor.execute("""
                UPDATE DELIVERY
                SET delivery_status = ?, tracking_info = ?
                WHERE order_id = ?
            """, (new_status, tracking_info, order_id))
        else:
            cursor.execute("""
                UPDATE DELIVERY
                SET delivery_status = ?
                WHERE order_id = ?
            """, (new_status, order_id))
        
        # If delivered, set delivery_date and update order status
        if new_status == 'delivered':
            cursor.execute("""
                UPDATE DELIVERY
                SET delivery_date = datetime('now', 'localtime')
                WHERE order_id = ?
            """, (order_id,))
            
            cursor.execute("""
                UPDATE ORDERS
                SET order_status = 'delivered'
                WHERE order_id = ?
            """, (order_id,))
        
        conn.commit()
        return cursor.rowcount > 0
    except Exception as e:
        print(f"Error updating delivery status: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

def get_seller_deliveries(seller_id: int, status: str = None) -> List[Dict]:
    """
    Fetches all deliveries for a seller's orders.
    Optionally filter by delivery status.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        if status:
            cursor.execute("""
                SELECT 
                    d.delivery_id,
                    d.order_id,
                    d.delivery_date,
                    d.delivery_status,
                    d.delivery_address,
                    d.tracking_info,
                    o.order_date,
                    o.total_amount,
                    b.full_name as buyer_name,
                    b.phone_number as buyer_phone
                FROM DELIVERY d
                JOIN ORDERS o ON d.order_id = o.order_id
                JOIN BUYER b ON o.buyer_id = b.buyer_id
                WHERE o.seller_id = ? AND d.delivery_status = ?
                ORDER BY o.order_date DESC
            """, (seller_id, status))
        else:
            cursor.execute("""
                SELECT 
                    d.delivery_id,
                    d.order_id,
                    d.delivery_date,
                    d.delivery_status,
                    d.delivery_address,
                    d.tracking_info,
                    o.order_date,
                    o.total_amount,
                    b.full_name as buyer_name,
                    b.phone_number as buyer_phone
                FROM DELIVERY d
                JOIN ORDERS o ON d.order_id = o.order_id
                JOIN BUYER b ON o.buyer_id = b.buyer_id
                WHERE o.seller_id = ?
                ORDER BY o.order_date DESC
            """, (seller_id,))
        
        deliveries = cursor.fetchall()
        return [dict(row) for row in deliveries]
    finally:
        conn.close()

def get_buyer_deliveries(buyer_id: int) -> List[Dict]:
    """Fetches all delivery information for a buyer's orders."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                d.delivery_id,
                d.order_id,
                d.delivery_date,
                d.delivery_status,
                d.delivery_address,
                d.tracking_info,
                o.order_date,
                o.total_amount,
                s.full_name as seller_name,
                s.phone_number as seller_phone
            FROM DELIVERY d
            JOIN ORDERS o ON d.order_id = o.order_id
            JOIN SELLER s ON o.seller_id = s.seller_id
            WHERE o.buyer_id = ?
            ORDER BY o.order_date DESC
        """, (buyer_id,))
        
        deliveries = cursor.fetchall()
        return [dict(row) for row in deliveries]
    finally:
        conn.close()

def get_pending_deliveries_count(seller_id: int) -> int:
    """Returns count of pending deliveries for a seller."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT COUNT(*) as count
            FROM DELIVERY d
            JOIN ORDERS o ON d.order_id = o.order_id
            WHERE o.seller_id = ? 
            AND d.delivery_status IN ('pending', 'in_transit')
        """, (seller_id,))
        result = cursor.fetchone()
        return result['count'] if result else 0
    finally:
        conn.close()
        