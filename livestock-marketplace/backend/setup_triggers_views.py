# backend/setup_triggers_only.py
"""
Add triggers and views to existing database
Run this when your database and tables already exist
Usage: python setup_triggers_only.py
"""

import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.db.triggers_views import create_triggers_and_views

if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("ADDING TRIGGERS AND VIEWS TO EXISTING DATABASE")
    print("=" * 60 + "\n")
    
    try:
        result = create_triggers_and_views()
        
        if result:
            print("\n" + "=" * 60)
            print("✅ SUCCESS! Database updated with:")
            print("=" * 60)
            print("  ✓ 4 Triggers:")
            print("    - trg_mark_animal_unavailable")
            print("    - trg_update_seller_revenue")
            print("    - trg_relist_animal_on_cancel")
            print("    - trg_prevent_duplicate_review")
            print("\n  ✓ 3 Views:")
            print("    - vw_available_animals")
            print("    - vw_buyer_order_summary")
            print("    - vw_seller_stats")
            print("\n" + "=" * 60)
            print("Your application is ready to use!")
            print("=" * 60)
        else:
            print("\n❌ Setup  errors. Check messages above.")
            sys.exit(1)
            
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        sys.exit(1)