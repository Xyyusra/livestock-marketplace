# backend/app/models/livestock.py

from ..db.sqlite_utils import get_db_connection 
from typing import Optional, Dict

def get_seller_by_email(email: str) -> Optional[Dict]:
    """Fetches a seller's record by email."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT seller_id, full_name, email, password_hash, verification_status FROM SELLER WHERE email = ?", (email,))
        seller = cursor.fetchone()
        return dict(seller) if seller else None
    finally:
        conn.close()

def get_buyer_by_email(email: str) -> Optional[Dict]:
    """Fetches a buyer's record by email."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT buyer_id, full_name, email, password_hash FROM BUYER WHERE email = ?", (email,))
        buyer = cursor.fetchone()
        return dict(buyer) if buyer else None
    finally:
        conn.close()

# --- NEW FUNCTIONS FOR SIGNUP ---

def create_buyer(full_name: str, phone_number: str, email: str, address: str, password_hash: str) -> int:
    """Inserts a new buyer into the BUYER table and returns their new ID."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO BUYER (full_name, phone_number, email, address, password_hash) 
            VALUES (?, ?, ?, ?, ?)
        """, (full_name, phone_number, email, address, password_hash))
        conn.commit()
        return cursor.lastrowid 
    finally:
        conn.close()

def create_seller(cnic: str, full_name: str, phone_number: str, email: str, address: str, password_hash: str) -> int:
    """Inserts a new seller into the SELLER table and returns their new ID."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO SELLER (cnic, full_name, phone_number, email, address, password_hash, verification_status) 
            VALUES (?, ?, ?, ?, ?, ?, 'pending')
        """, (cnic, full_name, phone_number, email, address, password_hash))
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()
def create_animal(seller_id, category, animal_type, breed, age_months, weight_kg, price, description, health_status, image_url=''):
    """Inserts a new animal listing into the ANIMAL table."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO ANIMAL (
                seller_id, category, animal_type, breed, age_months, weight_kg, price, description, health_status, image_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            seller_id, category, animal_type, breed, age_months, weight_kg, price, description, health_status, image_url
        ))
        conn.commit()
        return cursor.lastrowid
    finally:
        conn.close()

def get_seller_listings(seller_id: int):
    """Fetches all animals listed by a specific seller."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT * FROM ANIMAL 
            WHERE seller_id = ? 
            AND is_available = 1
            ORDER BY is_available DESC
        """, (seller_id,))
        animals = cursor.fetchall()
        return [dict(row) for row in animals]
    finally:
        conn.close()

def get_seller_stats(seller_id: int):
    """Calculates total sales and revenue for a seller."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                COUNT(order_id) as total_sales,
                SUM(total_amount) as total_revenue
            FROM ORDERS 
            WHERE seller_id = ? AND order_status = 'confirmed'
        """, (seller_id,))
        stats = cursor.fetchone()
        
        # Handle cases where result is None or fields are None
        result = {"total_sales": 0, "total_revenue": 0}
        if stats:
            result["total_sales"] = stats["total_sales"] or 0
            result["total_revenue"] = stats["total_revenue"] or 0
            
        return result
    finally:
        conn.close()
        
# backend/app/models/livestock.py

# ... existing functions ...

def delete_animal_db(animal_id, seller_id):
    """Deletes an animal listing (only if it belongs to that seller)."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM ANIMAL WHERE animal_id = ? AND seller_id = ?", (animal_id, seller_id))
        conn.commit()
        return cursor.rowcount > 0 # Returns True if a row was deleted
    finally:
        conn.close()

# backend/app/models/livestock.py

def update_animal_db(animal_id, seller_id, data):
    """Updates listing details."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE ANIMAL 
            SET category = ?, animal_type = ?, breed = ?, age_months = ?, 
                weight_kg = ?, price = ?, description = ?, health_status = ?, is_available = ?
            WHERE animal_id = ? AND seller_id = ?
        """, (
            data['category'], data['animal_type'], data['breed'], data['age_months'], 
            data['weight_kg'], data['price'], data['description'], data['health_status'], 
            data['is_available'],
            animal_id, seller_id
        ))
        conn.commit()
        return cursor.rowcount > 0
    finally:
        conn.close()
def get_animal_by_id(animal_id: int):
    """Fetches a single animal record by its ID."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM ANIMAL WHERE animal_id = ?", (animal_id,))
        animal = cursor.fetchone()
        return dict(animal) if animal else None
    finally:
        conn.close()
def get_available_animals(category=None):
    """Fetches all unsold animals, optionally filtered by category."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        if category and category != 'all':
            # We use LOWER() to make it case-insensitive (e.g., 'Cow' matches 'cow')
            cursor.execute("""
                SELECT * FROM ANIMAL 
                WHERE is_available = 1 AND LOWER(category) = LOWER(?)
                ORDER BY upload_date DESC
             """, (category,))
        else:
            cursor.execute("""
                SELECT * FROM ANIMAL 
                WHERE is_available = 1
                ORDER BY upload_date DESC
            """)
        animals = cursor.fetchall()
        return [dict(row) for row in animals]
    finally:
        conn.close()