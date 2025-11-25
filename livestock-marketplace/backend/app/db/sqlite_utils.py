# backend/app/db/sqlite_utils.py

import sqlite3
import os
from typing import Optional

# Since you run flask from the 'backend' folder, the DB file will be created there.
DATABASE_NAME = "livestock_marketplace.db"

def get_db_connection() -> sqlite3.Connection:
    """Establishes and returns a connection to the SQLite database."""
    conn = sqlite3.connect(DATABASE_NAME)
    # Enable foreign keys
    conn.execute("PRAGMA foreign_keys = ON;") 
    # Allow accessing columns by name (row['email'])
    conn.row_factory = sqlite3.Row 
    
    return conn  # <--- THIS WAS MISSING!

def init_db(schema_filename: str = 'create_tables.sql', seed_filename: Optional[str] = 'seed_data.sql'):
    """Initializes the database by running the schema and optional seed scripts."""
    
    # Path logic relative to 'backend' folder
    base_path = os.path.join('..', 'db') 
    
    schema_path = os.path.join(base_path, 'schema', schema_filename)
    seed_path = os.path.join(base_path, 'seed', seed_filename)
    
    conn = None
    try:
        conn = sqlite3.connect(DATABASE_NAME)
        cursor = conn.cursor()

        # 1. Run Schema
        print(f"--- Creating tables from: {schema_path} ---")
        with open(schema_path, 'r') as f:
            cursor.executescript(f.read())
        print("Schema loaded successfully.")

        # 2. Run Seed Data
        if seed_filename and os.path.exists(seed_path):
            print(f"--- Inserting seed data from: {seed_path} ---")
            with open(seed_path, 'r') as f:
                cursor.executescript(f.read())
            print("Seed data loaded successfully.")
            
        conn.commit()
        print("Database initialization complete.")

    except sqlite3.Error as e:
        print(f"❌ Database Error: {e}")
    except IOError as e:
        print(f"❌ File Error: {e}")
    finally:
        if conn:
            conn.close()