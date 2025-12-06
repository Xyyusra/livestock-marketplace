#!/usr/bin/env python3
"""
Script to recreate the database with all tables including CART.
Run this from your backend directory: python recreate_database.py
"""

import sqlite3
import os

# Path to your database file
DB_PATH = 'livestock_marketplace.db'  # Adjust this path if needed

# Path to your SQL schema file
SQL_SCHEMA_PATH = '../db/schema/create_tables.sql'  # Adjust this path if needed

def recreate_database():
    """Drops and recreates all tables in the database."""
    
    # Remove existing database file
    if os.path.exists(DB_PATH):
        print(f"Removing existing database: {DB_PATH}")
        os.remove(DB_PATH)
    
    # Create new database connection
    print(f"Creating new database: {DB_PATH}")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Read and execute SQL schema
    print(f"Reading schema from: {SQL_SCHEMA_PATH}")
    with open(SQL_SCHEMA_PATH, 'r') as f:
        sql_script = f.read()
    
    # Execute the entire SQL script
    print("Creating tables...")
    cursor.executescript(sql_script)
    
    conn.commit()
    print("✅ Database recreated successfully!")
    
    # Verify CART table exists
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='CART'")
    cart_table = cursor.fetchone()
    
    if cart_table:
        print("✅ CART table created successfully!")
        
        # Show all tables
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
        tables = cursor.fetchall()
        print(f"\nAll tables in database: {[t[0] for t in tables]}")
    else:
        print("❌ CART table was not created!")
    
    conn.close()

if __name__ == '__main__':
    try:
        recreate_database()
    except FileNotFoundError as e:
        print(f"❌ Error: Could not find file - {e}")
        print("Please adjust the paths in the script to match your project structure.")
    except Exception as e:
        print(f"❌ Error recreating database: {e}")