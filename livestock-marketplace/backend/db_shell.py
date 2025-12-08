# backend/db_shell.py

import sqlite3
import os
import sys

# Assume the DB file is in the same directory as this script (backend/)
DB_FILE = "livestock_marketplace.db" 

def run_sql_file(file_path):
    # This path is relative to the backend/ folder
    base_dir = os.path.dirname(os.path.abspath(__file__))
    full_path = os.path.join(base_dir, file_path)
    
    if not os.path.exists(full_path):
        print(f"\n❌ Error: File not found at {full_path}")
        return

    conn = None
    try:
        conn = sqlite3.connect(DB_FILE)
        print(f"\n--- Executing SQL from: {file_path} ---")
        
        with open(full_path, 'r', encoding='utf-8') as f:
            # executescript runs multiple statements separated by semicolons
            conn.executescript(f.read())
        
        conn.commit()
        print("✅ Script execution complete.")
        
    except sqlite3.Error as e:
        print(f"❌ SQL Error: {e}")
        conn.rollback()
    finally:
        if conn:
            conn.close()

if __name__ == '__main__':
    # Usage: python db_shell.py db/seed/seed_data.sql
    if len(sys.argv) < 2:
        print("Usage: python db_shell.py <path/to/sql/file.sql>")
    else:
        run_sql_file(sys.argv[1])