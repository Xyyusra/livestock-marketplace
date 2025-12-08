# Updated recreate_database.py

#!/usr/bin/env python3
"""
Script to recreate the database with all tables including CART and Seed Data.
Run this from your backend directory: python recreate_database.py
"""

import sqlite3
import os

DB_PATH = 'livestock_marketplace.db' 
SQL_SCHEMA_PATH = '../db/schema/create_tables.sql' 
# --- NEW: Define Path for Seed Data ---
SQL_SEED_PATH = '../db/seed/seed_data.sql' 

def recreate_database():
    """Drops, recreates all tables, and loads seed data."""
    
    # --- Remove existing DB and Create Connection (UNCHANGED) ---
    if os.path.exists(DB_PATH):
        print(f"Removing existing database: {DB_PATH}")
        os.remove(DB_PATH)
    
    print(f"Creating new database: {DB_PATH}")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # 1. EXECUTE SCHEMA
    print(f"Reading schema from: {SQL_SCHEMA_PATH}")
    with open(SQL_SCHEMA_PATH, 'r') as f:
        cursor.executescript(f.read())
    
    print("✅ Tables created successfully!")
    
    # 2. EXECUTE SEED DATA
    print(f"Reading seed data from: {SQL_SEED_PATH}")
    with open(SQL_SEED_PATH, 'r') as f:
        cursor.executescript(f.read())
    
    print("✅ Seed data loaded successfully!")
    
    conn.commit()
    
    # --- Verification (UNCHANGED) ---
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='CART'")
    cart_table = cursor.fetchone()
    
    print(f"✅ CART table created successfully: {bool(cart_table)}")
    
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = cursor.fetchall()
    print(f"\nAll tables in database: {[t[0] for t in tables]}")
    
    conn.close()

if __name__ == '__main__':
    try:
        recreate_database()
    except FileNotFoundError as e:
        print(f"❌ Error: Could not find file - {e}")
        print("Please adjust the paths in the script to match your project structure.")
    except Exception as e:
        print(f"❌ Error recreating database: {e}")