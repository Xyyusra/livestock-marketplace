# backend/app/api/routes.py

import os
import time
from werkzeug.utils import secure_filename
from flask import Blueprint, request, jsonify, current_app
from .auth import attempt_login, register_user
from ..models.livestock import create_animal, get_seller_listings, get_seller_stats, get_animal_by_id # Import the new function!
from ..db.sqlite_utils import get_db_connection
router = Blueprint('api_bp', __name__)

# --- LOGIN ENDPOINT ---
@router.route("/login", methods=["POST"])
def login_endpoint():
    data = request.get_json()
    if not data:
        return jsonify({"detail": "Missing JSON in request"}), 400

    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({"detail": "Missing email or password"}), 400
    
    user = attempt_login(email, password)
    
    if user:
        return jsonify({
            "message": "Login successful", 
            "user": user,
            "role": user['user_type'] 
        }), 200
    
    return jsonify({"detail": "Invalid credentials."}), 401

# --- REGISTER ENDPOINT ---
@router.route("/register", methods=["POST"])
def register_endpoint():
    data = request.get_json()
    if not data:
        return jsonify({"detail": "Missing JSON"}), 400

    user_type = data.get('user_type') 
    
    if not data.get('email') or not data.get('password') or not user_type:
        return jsonify({"detail": "Missing required fields"}), 400

    new_id = register_user(data, user_type)
    
    if new_id:
        return jsonify({"message": "User created", "user_id": new_id}), 201
    
    return jsonify({"detail": "Email already exists or invalid data"}), 409

# --- FILE UPLOAD HELPER ---
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# --- CREATE LISTING (With Image & Fixes) ---
@router.route("/animals", methods=["POST"])
def create_listing_endpoint():
    # 1. Handle Text Data
    seller_id = request.form.get('seller_id')
    category = request.form.get('category')
    animal_type = request.form.get('animal_type')
    price = request.form.get('price')
    
    if not all([seller_id, category, animal_type, price]):
        return jsonify({"detail": "Missing required fields"}), 400

    # 2. Handle Image Upload
    image_url = ""
    if 'image' in request.files:
        file = request.files['image']
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            unique_filename = f"{int(time.time())}_{filename}"
            
            # Save path: backend/app/static/uploads
            upload_folder = os.path.join(current_app.root_path, 'static', 'uploads')
            os.makedirs(upload_folder, exist_ok=True)
            
            file.save(os.path.join(upload_folder, unique_filename))
            image_url = f"/static/uploads/{unique_filename}"

    # 3. Save to Database (With Integer Conversion Fixes)
    animal_id = create_animal(
        seller_id=int(seller_id),
        category=category,
        animal_type=animal_type,
        breed=request.form.get('breed', 'N/A'),
        age_months=int(request.form.get('age_months', 0)),
        weight_kg=float(request.form.get('weight_kg', 0)),
        price=float(price),
        description=request.form.get('description', ''),
        health_status=request.form.get('health_status', 'healthy'),
        image_url=image_url 
    )
    
    if animal_id:
        return jsonify({"message": "Listing created", "animal_id": animal_id}), 201
    
    return jsonify({"detail": "Listing creation failed."}), 500

# --- SELLER DASHBOARD (With Integer Fix) ---
@router.route("/seller/dashboard", methods=["GET"])
def seller_dashboard_data():
    seller_id = request.args.get('seller_id')
    if not seller_id:
        return jsonify({"detail": "Seller ID required"}), 400
        
    # FIX: Convert string ID to Integer
    listings = get_seller_listings(int(seller_id))
    stats = get_seller_stats(int(seller_id))
    
    return jsonify({ "listings": listings, "stats": stats }), 200
# backend/app/api/routes.py

# ... (Add this at the very bottom) ...

@router.route("/debug/everything", methods=["GET"])
def debug_everything():
    """Dumps the entire database so we can see what's happening."""
    conn = get_db_connection()
    try:
        # 1. Get all Sellers
        sellers = conn.execute("SELECT seller_id, full_name, email FROM SELLER").fetchall()
        
        # 2. Get all Animals
        animals = conn.execute("SELECT animal_id, seller_id, animal_type, is_available FROM ANIMAL").fetchall()
        
        return jsonify({
            "ALL_SELLERS": [dict(row) for row in sellers],
            "ALL_ANIMALS": [dict(row) for row in animals],
            "MESSAGE": "If your animal is here, check the seller_id!"
        })
    finally:
        conn.close()
# backend/app/api/routes.py
# Import the new functions first!
from ..models.livestock import (
    create_animal, get_seller_listings, get_seller_stats, 
    delete_animal_db, update_animal_db # <--- Add these
)

# ... existing routes ...

# --- DELETE ANIMAL ---
@router.route("/animals/<int:animal_id>", methods=["DELETE"])
def delete_listing(animal_id):
    seller_id = request.args.get('seller_id') # Pass seller_id to ensure ownership
    
    if not seller_id:
        return jsonify({"detail": "Seller ID required"}), 400

    success = delete_animal_db(animal_id, int(seller_id))
    
    if success:
        return jsonify({"message": "Listing deleted"}), 200
    return jsonify({"detail": "Delete failed (Item not found or unauthorized)"}), 404

# --- UPDATE ANIMAL (Edit) ---
@router.route("/animals/<int:animal_id>", methods=["PUT"])
def update_listing(animal_id):
    data = request.get_json()
    seller_id = data.get('seller_id')
    
    if not seller_id:
        return jsonify({"detail": "Seller ID required"}), 400

    success = update_animal_db(animal_id, int(seller_id), data)
    
    if success:
        return jsonify({"message": "Listing updated"}), 200
    return jsonify({"detail": "Update failed"}), 404
@router.route("/animals/<int:animal_id>", methods=["GET"])
def get_single_animal(animal_id):
    animal = get_animal_by_id(animal_id)
    if animal:
        return jsonify(animal), 200
    return jsonify({"detail": "Animal not found."}), 404