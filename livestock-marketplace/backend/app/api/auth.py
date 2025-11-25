# backend/app/api/auth.py

import hashlib
from typing import Optional, Dict
from ..models.livestock import get_seller_by_email, get_buyer_by_email
# --- Dummy Hashing Function ---
def hash_password(password: str) -> str:
    """A dummy function to hash a password for comparison."""
    # WARNING: This is INSECURE for a real application. Use bcrypt or scrypt!
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

# --- Login Logic ---
def attempt_login(email: str, password: str, user_type: str) -> Optional[Dict]:
    """
    Attempts to log in a user (seller or buyer).
    Returns user dict on success, None on failure.
    """
    # 1. Calculate the hash of the password the user just typed
    hashed_password_attempt = hash_password(password)
    
    print(f"\n--- DEBUG LOGIN ATTEMPT ---")
    print(f"Email: {email}")
    print(f"User Type: {user_type}")
    print(f"Input Password: {password}")
    print(f"Generated Hash: {hashed_password_attempt}")

    user = None
    
    # 2. Fetch the user from the DB
    if user_type == 'seller':
        user = get_seller_by_email(email)
    elif user_type == 'buyer':
        user = get_buyer_by_email(email)
    else:
        print("Error: Invalid user type provided.")
        return None

    # 3. Check what we found
    if not user:
        print("❌ RESULT: User NOT FOUND in database.")
        print("---------------------------\n")
        return None

    print(f"✅ User Found: {user['full_name']}")
    print(f"Stored DB Hash: {user['password_hash']}")

    # 4. Compare Hashes
    if user['password_hash'] == hashed_password_attempt:
        print("✅ RESULT: Password MATCH! Login successful.")
        print("---------------------------\n")
        
        # Remove hash before returning for security
        # Convert sqlite3.Row to a standard dict to allow modification
        user_dict = dict(user) 
        del user_dict['password_hash'] 
        user_dict['user_type'] = user_type
        return user_dict
    
    print("❌ RESULT: Password MISMATCH.")
    print("---------------------------\n")
    return None