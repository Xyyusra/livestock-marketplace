# backend/app/api/routes.py

from flask import Blueprint, request, jsonify, abort
# Use relative import: .auth means 'auth.py' in the current directory (api)
from .auth import attempt_login
# Create a Flask Blueprint for organizing routes
router = Blueprint('api_bp', __name__)

@router.route("/login", methods=["POST"])
def login_endpoint():
    """API endpoint for user login (Buyer or Seller)."""
    
    # Ensure the request body is JSON
    data = request.get_json()
    if not data:
        return jsonify({"detail": "Missing JSON in request"}), 400

    email = data.get('email')
    password = data.get('password')
    user_type = data.get('user_type')

    # Basic input validation
    if not all([email, password, user_type]):
        return jsonify({"detail": "Missing email, password, or user_type"}), 400
    
    # Attempt to log in
    user = attempt_login(email, password, user_type)
    
    if user:
        # Successful login - In a real app, generate and return a JWT/Session cookie here.
        return jsonify({"message": "Login successful", "user": user}), 200
    
    # Failed login
    # Use 401 Unauthorized for invalid credentials
    return jsonify({"detail": "Invalid credentials or user type."}), 401