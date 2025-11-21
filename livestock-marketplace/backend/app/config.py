# File: /livestock-marketplace/livestock-marketplace/backend/app/config.py

import os

class Config:
    # Database configuration
    DB_USER = os.environ.get('DB_USER') or 'your_db_username'
    DB_PASSWORD = os.environ.get('DB_PASSWORD') or 'your_db_password'
    DB_HOST = os.environ.get('DB_HOST') or 'localhost'
    DB_PORT = os.environ.get('DB_PORT') or '1521'
    DB_NAME = os.environ.get('DB_NAME') or 'your_db_name'
    
    SQLALCHEMY_DATABASE_URI = f'oracle+cx_oracle://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}'
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Other configuration settings can be added here as needed
