# backend/app/models/transactions.py
import sqlite3
from ..db.sqlite_utils import get_db_connection

def create_order_transaction(buyer_id, seller_id, animal_id, price, delivery_address, payment_method):
    """
    Executes the full purchase transaction with Atomicity (ACID).
    Inserts into ORDERS, ORDER_ITEMS, and PAYMENT. 
    The TRIGGER in create_tables.sql automatically marks the animal as sold.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # 1. Start Transaction Block (Implicitly handled by SQLite/Python connection)
        
        # 2. Insert into ORDERS
        cursor.execute("""
            INSERT INTO ORDERS (buyer_id, seller_id, total_amount, order_status, delivery_address)
            VALUES (?, ?, ?, 'confirmed', ?)
        """, (buyer_id, seller_id, price, delivery_address))
        order_id = cursor.lastrowid

        # 3. Insert into ORDER_ITEMS (This triggers the database update on ANIMAL.is_available)
        cursor.execute("""
            INSERT INTO ORDER_ITEMS (order_id, animal_id, price_at_purchase)
            VALUES (?, ?, ?)
        """, (order_id, animal_id, price))

        # 4. Insert into PAYMENT (Simulating a successful payment record)
        cursor.execute("""
            INSERT INTO PAYMENT (order_id, payment_method, payment_status, amount)
            VALUES (?, ?, 'completed', ?)
        """, (order_id, payment_method, price))

        # 5. Commit the transaction (Saves all 3 records permanently)
        conn.commit()
        return {"success": True, "order_id": order_id}

    except sqlite3.Error as e:
        conn.rollback() # Undo all changes if any step failed (e.g., price constraint failed)
        print(f"Transaction failed: {e}")
        return {"success": False, "error": str(e)}
    finally:
        conn.close()