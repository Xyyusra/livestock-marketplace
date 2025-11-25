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