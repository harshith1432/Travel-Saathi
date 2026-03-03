from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import db, Trip, User, Match
from datetime import datetime

trips_bp = Blueprint('trips', __name__)

@trips_bp.route('/create', methods=['POST'])
@jwt_required()
def create_trip():
    user_id = get_jwt_identity()
    data = request.get_json()
    
    new_trip = Trip(
        user_id=user_id,
        from_location=data.get('from_location'),
        to_location=data.get('to_location'),
        date_time=datetime.fromisoformat(data.get('date_time')),
        mode=data.get('mode'),
        group_size=data.get('group_size', 1),
        preferences=data.get('preferences', {})
    )
    
    db.session.add(new_trip)
    db.session.commit()
    
    return jsonify({"message": "Trip created successfully", "trip_id": new_trip.id}), 201

@trips_bp.route('/discover', methods=['GET'])
@jwt_required()
def discover_companions():
    user_id = get_jwt_identity()
    from_loc = request.args.get('from_location')
    to_loc = request.args.get('to_location')
    
    # Basic discovery: find trips with same from/to locations (excluding own)
    query = Trip.query.filter(
        Trip.from_location.ilike(f"%{from_loc}%"),
        Trip.to_location.ilike(f"%{to_loc}%"),
        Trip.user_id != user_id,
        Trip.status == 'active'
    )
    
    trips = query.all()
    results = []
    for trip in trips:
        owner = User.query.get(trip.user_id)
        results.append({
            "trip_id": trip.id,
            "user": {
                "id": owner.id,
                "name": owner.name,
                "trust_score": owner.trust_score,
                "verified": owner.verified_status,
                "personality": owner.travel_personality
            },
            "from_location": trip.from_location,
            "to_location": trip.to_location,
            "date_time": trip.date_time.isoformat(),
            "mode": trip.mode
        })
    
    return jsonify(results)

@trips_bp.route('/request-match', methods=['POST'])
@jwt_required()
def request_match():
    user_id = get_jwt_identity()
    data = request.get_json()
    trip_id = data.get('trip_id')
    
    existing_match = Match.query.filter_by(trip_id=trip_id, matched_user_id=user_id).first()
    if existing_match:
        return jsonify({"message": "Request already sent"}), 400
    
    new_match = Match(
        trip_id=trip_id,
        matched_user_id=user_id,
        status='pending'
    )
    db.session.add(new_match)
    db.session.commit()
    
    return jsonify({"message": "Travel request sent"})

@trips_bp.route('/requests', methods=['GET'])
@jwt_required()
def get_incoming_requests():
    user_id = int(get_jwt_identity())
    
    # Find all active trips owned by this user
    user_trips = Trip.query.filter_by(user_id=user_id, status='active').all()
    trip_ids = [t.id for t in user_trips]
    
    # Find all matches for those trips
    requests = Match.query.filter(Match.trip_id.in_(trip_ids), Match.status == 'pending').all()
    
    results = []
    for req in requests:
        requester = User.query.get(req.matched_user_id)
        trip = Trip.query.get(req.trip_id)
        results.append({
            "request_id": req.id,
            "trip_id": trip.id,
            "destination": trip.to_location,
            "requester": {
                "id": requester.id,
                "name": requester.name,
                "trust_score": requester.trust_score
            },
            "timestamp": req.created_at.isoformat() + 'Z'
        })
    
    return jsonify(results)

@trips_bp.route('/handle-request', methods=['POST'])
@jwt_required()
def handle_request():
    data = request.get_json()
    request_id = data.get('request_id')
    action = data.get('action') # 'accepted' or 'rejected'
    
    match_req = Match.query.get_or_404(request_id)
    
    # Ensure the person handling the request is the owner of the trip
    trip = Trip.query.get(match_req.trip_id)
    if trip.user_id != int(get_jwt_identity()):
        return jsonify({"message": "Unauthorized"}), 403
    
    if action not in ['accepted', 'rejected']:
        return jsonify({"message": "Invalid action"}), 400
        
    match_req.status = action
    db.session.commit()
    
    return jsonify({"message": f"Request {action} successfully"})
