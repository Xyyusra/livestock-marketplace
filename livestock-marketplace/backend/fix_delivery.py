# backend/fix_delivery_records.py
"""
Script to fix existing delivery records by syncing them with order status.
Run this AFTER creating the new triggers.
"""

import sqlite3
import os

def fix_delivery_records():
    """Updates existing delivery records to match their order status."""
    
    db_path = os.path.join(os.path.dirname(__file__), 'livestock_marketplace.db')
    
    if not os.path.exists(db_path):
        print(f" Database not found at: {db_path}")
        return False
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print(" Fixing existing delivery records...")
        
        # Update delivery status based on current order status
        cursor.execute("""
            UPDATE DELIVERY
            SET delivery_status = CASE o.order_status
                WHEN 'confirmed' THEN 'pending'
                WHEN 'processing' THEN 'pending'
                WHEN 'shipped' THEN 'in_transit'
                WHEN 'delivered' THEN 'delivered'
                WHEN 'cancelled' THEN 'failed'
                ELSE 'pending'
            END,
            tracking_info = CASE 
                WHEN o.order_status IN ('shipped', 'delivered') AND DELIVERY.tracking_info IS NULL
                THEN 'TRK-MAN-' || substr('0000' || o.order_id, -4)
                ELSE DELIVERY.tracking_info
            END,
            delivery_date = CASE
                WHEN o.order_status = 'delivered' AND DELIVERY.delivery_date IS NULL
                THEN datetime('now', 'localtime')
                ELSE DELIVERY.delivery_date
            END
            FROM ORDERS o
            WHERE DELIVERY.order_id = o.order_id
        """)
        
        rows_updated = cursor.rowcount
        
        conn.commit()
        
        print(f"Updated {rows_updated} delivery records")
        
        # Show summary
        cursor.execute("""
            SELECT 
                delivery_status,
                COUNT(*) as count
            FROM DELIVERY
            GROUP BY delivery_status
        """)
        
        print("\n Delivery Status Summary:")
        for row in cursor.fetchall():
            print(f"   {row[0]}: {row[1]} records")
        
        # Show sample of fixed records
        cursor.execute("""
            SELECT 
                d.delivery_id,
                d.order_id,
                o.order_status,
                d.delivery_status,
                d.tracking_info
            FROM DELIVERY d
            JOIN ORDERS o ON d.order_id = o.order_id
            LIMIT 5
        """)
        
        print("\n📋 Sample Fixed Records:")
        print("DeliveryID | OrderID | Order Status | Delivery Status | Tracking")
        print("-" * 70)
        for row in cursor.fetchall():
            print(f"{row[0]:<11}| {row[1]:<8}| {row[2]:<13}| {row[3]:<16}| {row[4] or 'None'}")
        
        return True
        
    except sqlite3.Error as e:
        print(f" Error fixing delivery records: {e}")
        conn.rollback()
        return False
    finally:
        conn.close()

if __name__ == "__main__":
    print("=" * 70)
    print("DELIVERY RECORDS FIX SCRIPT")
    print("=" * 70)
    fix_delivery_records()
    print("\n Done! New orders will automatically sync delivery status.")