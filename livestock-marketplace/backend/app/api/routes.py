# backend/app/api/routes.py

import os
import time
from werkzeug.utils import secure_filename
from flask import Blueprint, request, jsonify, current_app
from .auth import attempt_login, register_user
from ..models.livestock import (
    create_animal, 
    get_seller_listings, 
    get_seller_stats, 
    get_animal_by_id, 
    get_available_animals # <--- MAKE SURE THIS IS HERE
)
from ..db.sqlite_utils import get_db_connection
from ..models.transactions import create_order_transaction
from ..models.buyer import add_to_cart, checkout_cart, clear_cart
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

#buyer
from ..models.buyer import (
    get_buyer_orders, 
    get_buyer_stats, 
    get_recommendations,
    get_buyer_cart,
    add_to_cart,
    remove_from_cart,
    clear_cart,
    checkout_cart
)

# --- BUYER DASHBOARD ENDPOINT ---
@router.route("/buyer/dashboard", methods=["GET"])
def buyer_dashboard_data():
    """
    Fetches all data needed for buyer dashboard:
    - Recent orders
    - Statistics (total orders, spending, etc.)
    - Recommended animals
    """
    buyer_id = request.args.get('buyer_id')
    
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    
    try:
        buyer_id = int(buyer_id)
        
        # Fetch all dashboard data
        orders = get_buyer_orders(buyer_id)
        stats = get_buyer_stats(buyer_id)
        recommendations = get_recommendations(buyer_id)
        
        return jsonify({
            "orders": orders,
            "stats": stats,
            "recommendations": recommendations
        }), 200
        
    except ValueError:
        return jsonify({"detail": "Invalid buyer ID format"}), 400
    except Exception as e:
        print(f"Dashboard error: {e}")
        return jsonify({"detail": "Failed to fetch dashboard data"}), 500

# --- GET BUYER ORDERS ---
@router.route("/buyer/orders", methods=["GET"])
def get_orders_endpoint():
    """Fetches all orders for a buyer."""
    buyer_id = request.args.get('buyer_id')
    
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    
    try:
        orders = get_buyer_orders(int(buyer_id))
        return jsonify({"orders": orders}), 200
    except Exception as e:
        print(f"Orders fetch error: {e}")
        return jsonify({"detail": "Failed to fetch orders"}), 500

# --- GET BUYER CART ---
@router.route("/buyer/cart", methods=["GET"])
def get_cart_endpoint():
    """Fetches buyer's cart items with seller validation."""
    buyer_id = request.args.get('buyer_id')
    
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    
    try:
        cart_items = get_buyer_cart(int(buyer_id))
        return jsonify({"cart": cart_items}), 200
    except Exception as e:
        print(f"Cart fetch error: {e}")
        return jsonify({"detail": "Failed to fetch cart"}), 500

# --- ADD TO CART (with seller validation) ---
@router.route("/buyer/cart/add", methods=["POST"])
def add_to_cart_endpoint():
    """Adds an animal to buyer's cart with seller validation."""
    data = request.get_json()
    
    buyer_id = data.get('buyer_id')
    animal_id = data.get('animal_id')
    seller_id = data.get('seller_id')
    
    if not buyer_id or not animal_id or not seller_id:
        return jsonify({"detail": "Buyer ID, Animal ID, and Seller ID required"}), 400
    
    try:
        result = add_to_cart(int(buyer_id), int(animal_id), int(seller_id))
        
        if result["success"]:
            return jsonify(result), 201
        else:
            return jsonify(result), 400
            
    except Exception as e:
        print(f"Add to cart error: {e}")
        return jsonify({"detail": "Failed to add to cart"}), 500

# --- REMOVE FROM CART ---
@router.route("/buyer/cart/remove", methods=["DELETE"])
def remove_from_cart_endpoint():
    """Removes an animal from buyer's cart."""
    data = request.get_json()
    
    buyer_id = data.get('buyer_id')
    animal_id = data.get('animal_id')
    
    if not buyer_id or not animal_id:
        return jsonify({"detail": "Buyer ID and Animal ID required"}), 400
    
    try:
        success = remove_from_cart(int(buyer_id), int(animal_id))
        
        if success:
            return jsonify({"message": "Removed from cart successfully"}), 200
        else:
            return jsonify({"detail": "Item not found in cart"}), 404
            
    except Exception as e:
        print(f"Remove from cart error: {e}")
        return jsonify({"detail": "Failed to remove from cart"}), 500

# --- CLEAR CART ---
@router.route("/buyer/cart/clear", methods=["DELETE"])
def clear_cart_endpoint():
    """Clears all items from buyer's cart."""
    buyer_id = request.args.get('buyer_id')
    
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    
    try:
        success = clear_cart(int(buyer_id))
        
        if success:
            return jsonify({"message": "Cart cleared successfully"}), 200
        else:
            return jsonify({"detail": "Failed to clear cart"}), 500
            
    except Exception as e:
        print(f"Clear cart error: {e}")
        return jsonify({"detail": "Failed to clear cart"}), 500

# --- CHECKOUT CART (Multiple Items) ---
@router.route("/checkout/cart", methods=["POST"])
def checkout_cart_route():
    """Processes checkout for multiple items in cart."""
    data = request.get_json()
    
    buyer_id = data.get('buyer_id')
    delivery_address = data.get('delivery_address')
    payment_method = data.get('payment_method')
    
    if not all([buyer_id, delivery_address, payment_method]):
        return jsonify({"detail": "Missing required fields"}), 400

    try:
        result = checkout_cart(
            buyer_id=int(buyer_id),
            delivery_address=delivery_address,
            payment_method=payment_method
        )
        
        if result['success']:
            return jsonify({
                "message": "Order confirmed successfully!", 
                "order_id": result['order_id']
            }), 201
        else:
            return jsonify({"detail": result['error']}), 400
    
    except Exception as e:
        print(f"Cart checkout error: {e}")
        return jsonify({"detail": f"Checkout failed: {str(e)}"}), 500
    
# --- GET ANIMAL DETAILS (For marketplace browsing) ---
@router.route("/animals/<int:animal_id>", methods=["GET"])
def get_animal_details(animal_id):
    """Fetches detailed information about a specific animal."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                a.*,
                s.full_name as seller_name,
                s.phone_number as seller_phone,
                s.verification_status
            FROM ANIMAL a
            JOIN SELLER s ON a.seller_id = s.seller_id
            WHERE a.animal_id = ?
        """, (animal_id,))
        
        animal = cursor.fetchone()
        
        if animal:
            return jsonify({"animal": dict(animal)}), 200
        else:
            return jsonify({"detail": "Animal not found"}), 404
            
    except Exception as e:
        print(f"Animal fetch error: {e}")
        return jsonify({"detail": "Failed to fetch animal details"}), 500
    finally:
        conn.close()

# --- BROWSE MARKETPLACE ---
@router.route("/marketplace", methods=["GET"])
def browse_marketplace():
    """
    Fetches available animals for marketplace browsing.
    Supports filtering by category, price range, etc.
    """
    category = request.args.get('category')
    min_price = request.args.get('min_price')
    max_price = request.args.get('max_price')
    limit = request.args.get('limit', 20)
    
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        query = """
            SELECT 
                a.animal_id,
                a.category,
                a.animal_type,
                a.breed,
                a.age_months,
                a.weight_kg,
                a.price,
                a.image_url,
                s.full_name as seller_name,
                s.verification_status
            FROM ANIMAL a
            JOIN SELLER s ON a.seller_id = s.seller_id
            WHERE a.is_available = 1
        """
        
        params = []
        
        if category:
            query += " AND a.category = ?"
            params.append(category)
        
        if min_price:
            query += " AND a.price >= ?"
            params.append(float(min_price))
        
        if max_price:
            query += " AND a.price <= ?"
            params.append(float(max_price))
        
        query += " ORDER BY a.created_at DESC LIMIT ?"
        params.append(int(limit))
        
        cursor.execute(query, params)
        animals = cursor.fetchall()
        
        return jsonify({
            "animals": [dict(row) for row in animals],
            "count": len(animals)
        }), 200
        
    except Exception as e:
        print(f"Marketplace error: {e}")
        return jsonify({"detail": "Failed to fetch marketplace data"}), 500
    finally:
        conn.close()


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
@router.route("/checkout", methods=["POST"])
def checkout_route():
    data = request.get_json()
    
    required = ['buyer_id', 'animal_id', 'seller_id', 'total_amount', 'delivery_address', 'payment_method']
    if not all(data.get(field) for field in required):
        return jsonify({"detail": f"Missing required fields. Required: {required}"}), 400

    try:
        result = create_order_transaction(
            buyer_id=int(data['buyer_id']),
            seller_id=int(data['seller_id']),
            animal_id=int(data['animal_id']),
            total_amount=float(data['total_amount']),
            delivery_address=data['delivery_address'],
            payment_method=data['payment_method']
        )
        
        if result['success']:
            return jsonify({
                "message": "Order confirmed successfully!", 
                "order_id": result['order_id']
            }), 201
        else:
            return jsonify({"detail": result['error']}), 400
    
    except ValueError as e:
        return jsonify({"detail": f"Invalid data format: {str(e)}"}), 400
    except Exception as e:
        print(f"Checkout error: {e}")
        return jsonify({"detail": f"Checkout failed: {str(e)}"}), 500

@router.route("/cart/add", methods=["POST"])
def add_to_cart_route():
    data = request.get_json()
    buyer_id = data.get('buyer_id')
    animal_id = data.get('animal_id')
    
    if not buyer_id or not animal_id:
        return jsonify({"detail": "Missing buyer or animal ID."}), 400
        
    result_id = add_to_cart(int(buyer_id), int(animal_id))
    
    if result_id:
        return jsonify({"message": "Item added to cart.", "cart_id": result_id}), 200
         
    return jsonify({"detail": "Failed to add item (may be unavailable)."}, 409)
@router.route("/market", methods=["GET"])
def get_market_listings():
    category = request.args.get('category')
    # This calls the function we just added to the model
    animals = get_available_animals(category)
    return jsonify(animals), 200