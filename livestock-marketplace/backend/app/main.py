# backend/app/main.py

from flask import Flask
from flask_cors import CORS # Import CORS
from .api.routes import router as api_router

app = Flask(__name__)

# --- THE FIX ---
# Allow ALL routes (r"/*"), from ALL origins ("*"), with ALL methods/headers.
# supports_credentials=True is often needed if cookies/headers are involved.
CORS(app, resources={r"/*": {"origins": "*"}}) 

app.register_blueprint(api_router, url_prefix='/api') 

@app.route('/')
def home():
    return "Welcome to the Livestock Marketplace Backend!"

if __name__ == '__main__':
    app.run(debug=True)