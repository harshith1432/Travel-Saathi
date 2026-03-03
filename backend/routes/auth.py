from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from ..models import db, User, VerificationLog
from datetime import datetime

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if User.query.filter_by(email=data.get('email')).first():
        return jsonify({"message": "Email already registered"}), 400
    
    hashed_password = generate_password_hash(data.get('password'))
    
    new_user = User(
        name=data.get('name'),
        email=data.get('email'),
        phone=data.get('phone'),
        password_hash=hashed_password,
        age=data.get('age'),
        gender=data.get('gender')
    )
    
    db.session.add(new_user)
    db.session.commit()
    
    # Create registration log
    log = VerificationLog(user_id=new_user.id, type='Email', status='pending')
    db.session.add(log)
    db.session.commit()
    
    return jsonify({"message": "User registered successfully", "user_id": new_user.id}), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data.get('email')).first()
    
    if not user or not check_password_hash(user.password_hash, data.get('password')):
        return jsonify({"message": "Invalid credentials"}), 401
    
    access_token = create_access_token(identity=str(user.id))
    return jsonify({
        "access_token": access_token,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "trust_score": user.trust_score,
            "verified": user.verified_status
        }
    }), 200

@auth_bp.route('/profile', methods=['GET', 'PUT'])
@jwt_required()
def profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if request.method == 'GET':
        return jsonify({
            "name": user.name,
            "email": user.email,
            "phone": user.phone,
            "address": user.address,
            "age": user.age,
            "gender": user.gender,
            "bio": user.bio,
            "travel_personality": user.travel_personality,
            "languages": user.languages,
            "trust_score": user.trust_score,
            "verified": user.verified_status
        })
    
    data = request.get_json()
    user.name = data.get('name', user.name)
    user.phone = data.get('phone', user.phone)
    user.address = data.get('address', user.address)
    user.age = data.get('age', user.age)
    user.gender = data.get('gender', user.gender)
    user.bio = data.get('bio', user.bio)
    user.travel_personality = data.get('travel_personality', user.travel_personality)
    user.languages = data.get('languages', user.languages)
    user.emergency_contact = data.get('emergency_contact', user.emergency_contact)
    
    db.session.commit()
    return jsonify({"message": "Profile updated successfully"})

@auth_bp.route('/profile/<int:user_id>', methods=['GET'])
@jwt_required()
def get_public_profile(user_id):
    user = User.query.get_or_404(user_id)
    return jsonify({
        "id": user.id,
        "name": user.name,
        "bio": user.bio,
        "phone": user.phone,
        "address": user.address,
        "age": user.age,
        "gender": user.gender,
        "travel_personality": user.travel_personality,
        "languages": user.languages,
        "trust_score": user.trust_score,
        "verified": user.verified_status,
        "created_at": user.created_at.isoformat() + 'Z'
    })
