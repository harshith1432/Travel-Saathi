from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import db, Message, User, Trip, Match
from flask_socketio import emit

chat_bp = Blueprint('chat', __name__)

@chat_bp.route('/history/<int:other_user_id>', methods=['GET'])
@jwt_required()
def get_chat_history(other_user_id):
    user_id = get_jwt_identity()
    
    messages = Message.query.filter(
        ((Message.sender_id == user_id) & (Message.receiver_id == other_user_id)) |
        ((Message.sender_id == other_user_id) & (Message.receiver_id == user_id))
    ).order_by(Message.timestamp.asc()).all()
    
    results = []
    for msg in messages:
        results.append({
            "sender_id": msg.sender_id,
            "message": msg.message,
            "timestamp": msg.timestamp.isoformat() + 'Z',
            "is_read": msg.is_read
        })
        if msg.receiver_id == user_id:
            msg.is_read = True
    
    db.session.commit()
    return jsonify(results)

@chat_bp.route('/active', methods=['GET'])
@jwt_required()
def get_active_chats():
    user_id = int(get_jwt_identity())
    
    # Active chats are users with whom we have an 'accepted' match
    # Cases: 1. I requested and was accepted, 2. I was requested and I accepted
    
    # Cases where I am the requester
    matches_as_requester = db.session.query(Match, Trip).join(Trip, Match.trip_id == Trip.id).filter(
        Match.matched_user_id == user_id,
        Match.status == 'accepted'
    ).all()
    
    # Cases where I am the trip owner
    matches_as_owner = db.session.query(Match, Trip).join(Trip, Match.trip_id == Trip.id).filter(
        Trip.user_id == user_id,
        Match.status == 'accepted'
    ).all()
    
    active_user_ids = set()
    for m, t in matches_as_requester:
        active_user_ids.add(t.user_id)
    for m, t in matches_as_owner:
        active_user_ids.add(m.matched_user_id)
        
    results = []
    if active_user_ids:
        users = User.query.filter(User.id.in_(list(active_user_ids))).all()
        for u in users:
            # Optionally get last message
            last_msg = Message.query.filter(
                ((Message.sender_id == user_id) & (Message.receiver_id == u.id)) |
                ((Message.sender_id == u.id) & (Message.receiver_id == user_id))
            ).order_by(Message.timestamp.desc()).first()
            
            results.append({
                "id": u.id,
                "name": u.name,
                "last_message": last_msg.message if last_msg else "Start a conversation",
                "timestamp": last_msg.timestamp.isoformat() + 'Z' if last_msg else None
            })
            
    return jsonify(results)

@chat_bp.route('/send', methods=['POST'])
@jwt_required()
def send_message():
    sender_id = int(get_jwt_identity())
    data = request.get_json()
    receiver_id = data.get('receiver_id')
    content = data.get('message')
    
    if not receiver_id or not content:
        return jsonify({"message": "Missing fields"}), 400
        
    # Security check: Are they matched?
    is_matched = db.session.query(Match).join(Trip, Match.trip_id == Trip.id).filter(
        Match.status == 'accepted',
        (
            ((Match.matched_user_id == sender_id) & (Trip.user_id == receiver_id)) |
            ((Match.matched_user_id == receiver_id) & (Trip.user_id == sender_id))
        )
    ).first()
    
    if not is_matched:
        return jsonify({"message": "You can only message accepted companions"}), 403
        
    new_msg = Message(
        sender_id=sender_id,
        receiver_id=receiver_id,
        message=content
    )
    db.session.add(new_msg)
    db.session.commit()
    
    return jsonify({"message": "Sent", "id": new_msg.id})
