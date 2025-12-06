# backend/app/models/transactions.py
import sqlite3
from ..db.sqlite_utils import get_db_connection

def create_order_transaction(buyer_id, seller_id, animal_id, total_amount, delivery_address, payment_method):
    """
    Executes the full purchase transaction with Atomicity (ACID).
    Inserts into ORDERS, ORDER_ITEMS, and PAYMENT. 
    Updates ANIMAL.is_available to mark as sold.
    
    Args:
        buyer_id: ID of the buyer
        seller_id: ID of the seller
        animal_id: ID of the animal being purchased
        total_amount: Total amount including delivery charge
        delivery_address: Delivery address for the order
        payment_method: Payment method ('cash_on_delivery' or 'online_payment')
    
    Returns:
        Dict with success status and order_id or error message
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # 1. Verify animal exists and is available
        cursor.execute("SELECT price FROM ANIMAL WHERE animal_id = ? AND is_available = 1", (animal_id,))
        animal = cursor.fetchone()
        
        if not animal:
            return {"success": False, "error": "Animal not found or already sold"}
        
        # 2. Insert into ORDERS
        cursor.execute("""
            INSERT INTO ORDERS (buyer_id, seller_id, total_amount, order_status, delivery_address)
            VALUES (?, ?, ?, 'confirmed', ?)
        """, (buyer_id, seller_id, total_amount, delivery_address))
        order_id = cursor.lastrowid

        # 3. Insert into ORDER_ITEMS
        animal_price = animal['price']
        cursor.execute("""
            INSERT INTO ORDER_ITEMS (order_id, animal_id, price_at_purchase)
            VALUES (?, ?, ?)
        """, (order_id, animal_id, animal_price))

        # 4. Insert into PAYMENT
        cursor.execute("""
            INSERT INTO PAYMENT (order_id, payment_method, payment_status, amount)
            VALUES (?, ?, 'completed', ?)
        """, (order_id, payment_method, total_amount))
        
        # 5. Mark animal as unavailable (sold)
        cursor.execute("""
            UPDATE ANIMAL SET is_available = 0 WHERE animal_id = ?
        """, (animal_id,))

        # 6. Commit the transaction
        conn.commit()
        return {"success": True, "order_id": order_id}

    except sqlite3.Error as e:
        conn.rollback()
        print(f"Transaction failed: {e}")
        return {"success": False, "error": str(e)}
    finally:
        conn.close()