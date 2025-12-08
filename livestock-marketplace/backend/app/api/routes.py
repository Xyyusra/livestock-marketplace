import os
import time
from werkzeug.utils import secure_filename
from flask import Blueprint, request, jsonify, current_app

# --- IMPORTS ---
from .auth import attempt_login, register_user
from ..db.sqlite_utils import get_db_connection

# Model Imports
from ..models.livestock import (
    create_animal, 
    get_seller_listings, 
    get_seller_stats, 
    get_animal_by_id, 
    get_available_animals,
    delete_animal_db, 
    update_animal_db
)
from ..models.seller import (
    get_seller_orders, 
    update_order_status,
    get_seller_reviews,        # New Import
    get_seller_rating_metrics  # New Import
)
from ..models.transactions import create_order_transaction
from ..models.buyer import (
    get_buyer_orders, 
    get_buyer_stats, 
    get_recommendations,
    get_buyer_cart,
    add_to_cart,
    remove_from_cart,
    clear_cart,
    checkout_cart,
    submit_review              
)

router = Blueprint('api_bp', __name__)

# --- CONFIG ---
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


# ==========================================
# 1. AUTHENTICATION
# ==========================================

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


# ==========================================
# 2. SELLER DASHBOARD, ORDERS & REVIEWS
# ==========================================

@router.route("/seller/dashboard", methods=["GET"])
def seller_dashboard_data():
    seller_id = request.args.get('seller_id')
    if not seller_id:
        return jsonify({"detail": "Seller ID required"}), 400
        
    listings = get_seller_listings(int(seller_id))
    stats = get_seller_stats(int(seller_id))
    
    return jsonify({ "listings": listings, "stats": stats }), 200

@router.route("/seller/orders", methods=["GET"])
def get_seller_orders_route():
    seller_id = request.args.get('seller_id')
    if not seller_id:
        return jsonify({"detail": "Seller ID required"}), 400
    
    orders = get_seller_orders(int(seller_id))
    return jsonify(orders), 200

@router.route("/order/status/<int:order_id>", methods=["PUT"])
def update_order_status_route(order_id):
    data = request.get_json()
    new_status = data.get('status')
    
    if new_status not in ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled']:
        return jsonify({"detail": "Invalid status."}), 400

    if update_order_status(order_id, new_status):
        return jsonify({"message": f"Order {order_id} status updated to {new_status}"}), 200
    
    return jsonify({"detail": "Order not found or update failed."}, 404)

@router.route("/sellers/<int:seller_id>/reviews", methods=["GET"])
def get_seller_reviews_route(seller_id):
    """Fetches all detailed reviews for a specific seller."""
    try:
        reviews = get_seller_reviews(seller_id)
        return jsonify(reviews), 200
    except Exception as e:
        print(f"Error fetching reviews: {e}")
        return jsonify({"detail": "Failed to fetch reviews"}), 500


# ==========================================
# 3. ANIMAL MANAGEMENT (CRUD) & MARKET
# ==========================================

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
            
            upload_folder = os.path.join(current_app.root_path, 'static', 'uploads')
            os.makedirs(upload_folder, exist_ok=True)
            
            file.save(os.path.join(upload_folder, unique_filename))
            image_url = f"/static/uploads/{unique_filename}"

    # 3. Save to Database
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

@router.route("/animals/<int:animal_id>", methods=["DELETE"])
def delete_listing(animal_id):
    seller_id = request.args.get('seller_id')
    if not seller_id:
        return jsonify({"detail": "Seller ID required"}), 400

    success = delete_animal_db(animal_id, int(seller_id))
    if success:
        return jsonify({"message": "Listing deleted"}), 200
    return jsonify({"detail": "Delete failed (Item not found or unauthorized)"}), 404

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
def get_animal_details(animal_id):
    """Fetches detailed info about a specific animal including Seller ratings."""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        
        # 1. Fetch Animal and basic Seller info
        cursor.execute("""
            SELECT 
                a.*,
                s.full_name as seller_name,
                s.phone_number as seller_phone,
                s.verification_status,
                s.seller_id 
            FROM ANIMAL a
            JOIN SELLER s ON a.seller_id = s.seller_id
            WHERE a.animal_id = ?
        """, (animal_id,))
        
        animal = cursor.fetchone()
        
        if not animal:
            return jsonify({"detail": "Animal not found"}), 404
        
        animal_dict = dict(animal)
        
        # 2. Fetch Review Metrics using the seller_id
        seller_id = animal_dict['seller_id']
        rating_metrics = get_seller_rating_metrics(seller_id)
        
        # 3. Combine and return the data
        animal_dict['seller_rating'] = rating_metrics['average_rating']
        animal_dict['seller_review_count'] = rating_metrics['review_count']
        
        return jsonify({"animal": animal_dict}), 200
            
    except Exception as e:
        print(f"Animal fetch error: {e}")
        return jsonify({"detail": "Failed to fetch animal details"}), 500
    finally:
        conn.close()

@router.route("/market", methods=["GET"])
def browse_marketplace():
    """
    Combined Market Route: Supports browsing with filters.
    Usage: /market?category=Cow&min_price=1000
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
                a.animal_id, a.category, a.animal_type, a.breed, 
                a.age_months, a.weight_kg, a.price, a.image_url, a.description, a.seller_id,
                s.full_name as seller_name, s.verification_status
            FROM ANIMAL a
            JOIN SELLER s ON a.seller_id = s.seller_id
            WHERE a.is_available = 1
        """
        params = []
        
        if category and category.lower() != 'all':
            query += " AND LOWER(a.category) = LOWER(?)"
            params.append(category)
        
        if min_price:
            query += " AND a.price >= ?"
            params.append(float(min_price))
        
        if max_price:
            query += " AND a.price <= ?"
            params.append(float(max_price))
        
        # FIX: Changed 'created_at' to 'upload_date'
        query += " ORDER BY a.upload_date DESC LIMIT ?"
        params.append(int(limit))
        
        cursor.execute(query, params)
        animals = cursor.fetchall()
        
        return jsonify([dict(row) for row in animals]), 200
    finally:
        conn.close()


# ==========================================
# 4. BUYER DASHBOARD, CART & CHECKOUT
# ==========================================

@router.route("/buyer/dashboard", methods=["GET"])
def buyer_dashboard_data():
    buyer_id = request.args.get('buyer_id')
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    
    try:
        buyer_id = int(buyer_id)
        orders = get_buyer_orders(buyer_id)
        stats = get_buyer_stats(buyer_id)
        recommendations = get_recommendations(buyer_id)
        
        return jsonify({
            "orders": orders,
            "stats": stats,
            "recommendations": recommendations
        }), 200
    except Exception as e:
        print(f"Dashboard error: {e}")
        return jsonify({"detail": "Failed to fetch dashboard data"}), 500

@router.route("/buyer/orders", methods=["GET"])
def get_orders_endpoint():
    buyer_id = request.args.get('buyer_id')
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    try:
        orders = get_buyer_orders(int(buyer_id))
        return jsonify({"orders": orders}), 200
    except Exception as e:
        return jsonify({"detail": "Failed to fetch orders"}), 500

@router.route("/buyer/cart", methods=["GET"])
def get_cart_endpoint():
    buyer_id = request.args.get('buyer_id')
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    
    try:
        cart_items = get_buyer_cart(int(buyer_id))
        return jsonify({"cart": cart_items}), 200
    except Exception as e:
        return jsonify({"detail": "Failed to fetch cart"}), 500

@router.route("/buyer/cart/add", methods=["POST"])
def add_to_cart_endpoint():
    data = request.get_json()
    buyer_id = data.get('buyer_id')
    animal_id = data.get('animal_id')
    seller_id = data.get('seller_id')
    
    if not all([buyer_id, animal_id, seller_id]):
        return jsonify({"detail": "Missing IDs"}), 400
    
    result = add_to_cart(int(buyer_id), int(animal_id), int(seller_id))
    
    if result["success"]:
        return jsonify(result), 201
    else:
        return jsonify(result), 400

@router.route("/buyer/cart/remove", methods=["DELETE"])
def remove_from_cart_endpoint():
    data = request.get_json()
    buyer_id = data.get('buyer_id')
    animal_id = data.get('animal_id')
    
    if not buyer_id or not animal_id:
        return jsonify({"detail": "Buyer ID and Animal ID required"}), 400
    
    if remove_from_cart(int(buyer_id), int(animal_id)):
        return jsonify({"message": "Removed from cart successfully"}), 200
    return jsonify({"detail": "Item not found in cart"}), 404

@router.route("/buyer/cart/clear", methods=["DELETE"])
def clear_cart_endpoint():
    buyer_id = request.args.get('buyer_id')
    if not buyer_id:
        return jsonify({"detail": "Buyer ID required"}), 400
    
    if clear_cart(int(buyer_id)):
        return jsonify({"message": "Cart cleared successfully"}), 200
    return jsonify({"detail": "Failed to clear cart"}), 500

@router.route("/checkout/cart", methods=["POST"])
def checkout_cart_route():
    """Checkout entire cart"""
    data = request.get_json()
    buyer_id = data.get('buyer_id')
    delivery_address = data.get('delivery_address')
    payment_method = data.get('payment_method')
    
    if not all([buyer_id, delivery_address, payment_method]):
        return jsonify({"detail": "Missing required fields"}), 400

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

@router.route("/checkout", methods=["POST"])
def checkout_single_item_route():
    """Checkout single item (Buy Now)"""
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
    except Exception as e:
        return jsonify({"detail": f"Checkout failed: {str(e)}"}), 500


# ==========================================
# 5. REVIEWS
# ==========================================

@router.route("/review", methods=["POST"])
def review_submission():
    data = request.get_json()
    required_fields = ['buyer_id', 'seller_id', 'order_id', 'rating', 'comment']
    
    if not all(data.get(field) is not None for field in required_fields):
        return jsonify({"detail": "Missing required fields for review."}), 400

    try:
        success = submit_review(
            buyer_id=int(data['buyer_id']),
            seller_id=int(data['seller_id']),
            order_id=int(data['order_id']),
            rating=int(data['rating']),
            comment=data['comment']
        )
        
        if success:
            return jsonify({"message": "Review submitted successfully!"}), 201
        else:
            return jsonify({"detail": "Review failed. Order may not be delivered or data mismatch."}), 403
            
    except ValueError:
        return jsonify({"detail": "Invalid format for IDs or rating."}), 400
    except Exception as e:
        print(f"Route review error: {e}")
        return jsonify({"detail": "Server error during review submission."}), 500


# ==========================================
# 6. DEBUG
# ==========================================

@router.route("/debug/everything", methods=["GET"])
def debug_everything():
    conn = get_db_connection()
    try:
        sellers = conn.execute("SELECT seller_id, full_name, email FROM SELLER").fetchall()
        animals = conn.execute("SELECT animal_id, seller_id, animal_type, is_available FROM ANIMAL").fetchall()
        return jsonify({
            "ALL_SELLERS": [dict(row) for row in sellers],
            "ALL_ANIMALS": [dict(row) for row in animals],
        })
    finally:
        conn.close()