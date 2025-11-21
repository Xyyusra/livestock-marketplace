from flask import Blueprint, jsonify, request
from backend.app.models.livestock import Livestock
from backend.app.db.oracle_client import db_session

api = Blueprint('api', __name__)

@api.route('/livestock', methods=['GET'])
def get_livestock():
    livestock_list = db_session.query(Livestock).all()
    return jsonify([livestock.to_dict() for livestock in livestock_list])

@api.route('/livestock/<int:livestock_id>', methods=['GET'])
def get_livestock_by_id(livestock_id):
    livestock = db_session.query(Livestock).filter_by(id=livestock_id).first()
    if livestock:
        return jsonify(livestock.to_dict())
    return jsonify({'error': 'Livestock not found'}), 404

@api.route('/livestock', methods=['POST'])
def create_livestock():
    data = request.json
    new_livestock = Livestock(**data)
    db_session.add(new_livestock)
    db_session.commit()
    return jsonify(new_livestock.to_dict()), 201

@api.route('/livestock/<int:livestock_id>', methods=['PUT'])
def update_livestock(livestock_id):
    data = request.json
    livestock = db_session.query(Livestock).filter_by(id=livestock_id).first()
    if livestock:
        for key, value in data.items():
            setattr(livestock, key, value)
        db_session.commit()
        return jsonify(livestock.to_dict())
    return jsonify({'error': 'Livestock not found'}), 404

@api.route('/livestock/<int:livestock_id>', methods=['DELETE'])
def delete_livestock(livestock_id):
    livestock = db_session.query(Livestock).filter_by(id=livestock_id).first()
    if livestock:
        db_session.delete(livestock)
        db_session.commit()
        return jsonify({'message': 'Livestock deleted successfully'})
    return jsonify({'error': 'Livestock not found'}), 404