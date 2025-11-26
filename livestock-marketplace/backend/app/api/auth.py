# backend/app/api/auth.py

import hashlib
from typing import Optional, Dict
from ..models.livestock import (
    get_seller_by_email, 
    get_buyer_by_email, 
    create_buyer, 
    create_seller
)

# --- Hashing Helper ---
def hash_password(password: str) -> str:
    """A dummy function to hash a password for comparison."""
    # In a real app, use bcrypt.
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

# --- LOGIN LOGIC (Auto-Detects User Type) ---
def attempt_login(email: str, password: str) -> Optional[Dict]:
    """
    Attempts to log in. Checks Buyer table first, then Seller table.
    """
    hashed_password_attempt = hash_password(password)
    
    # 1. Try to find the user in the BUYER table first
    user = get_buyer_by_email(email)
    user_type = 'buyer'

    # 2. If not found, check the SELLER table
    if not user:
        user = get_seller_by_email(email)
        user_type = 'seller'

    # 3. If still not found, return None
    if not user:
        return None

    # 4. Check Password
    if user['password_hash'] == hashed_password_attempt:
        # Convert sqlite3.Row to dict
        user_dict = dict(user)
        if 'password_hash' in user_dict:
            del user_dict['password_hash']
        
        # Add user_type so frontend knows the role
        user_dict['user_type'] = user_type 
        return user_dict
    
    return None

# --- REGISTRATION LOGIC ---
def register_user(user_data: dict, user_type: str) -> Optional[int]:
    """
    Registers a new buyer or seller.
    """
    email = user_data.get('email')
    password = user_data.get('password')

    if not email or not password:
        return None

    if get_buyer_by_email(email) or get_seller_by_email(email):
        return None 
    
    password_hash = hash_password(password)
    
    if user_type == 'buyer':
        return create_buyer(
            full_name=user_data.get('full_name', ''),
            phone_number=user_data.get('phone_number', ''),
            email=email,
            address=user_data.get('address', ''),
            password_hash=password_hash
        )
        
    elif user_type == 'seller':
        return create_seller(
            cnic=user_data.get('cnic', ''), 
            full_name=user_data.get('full_name', ''),
            phone_number=user_data.get('phone_number', ''),
            email=email,
            address=user_data.get('address', ''),
            password_hash=password_hash
        )

    return None