def calculate_compatibility(user1, user2, trip1, trip2):
    """
    Calculates a compatibility score (0-100) between two users and their trips.
    factors:
    - Route similarity (already filtered by discovery, can be refined)
    - Time overlap
    - Interest similarity (personality)
    - Trust score
    """
    score = 0
    
    # Personality match (20 pts)
    if user1.travel_personality == user2.travel_personality:
        score += 20
    elif user1.travel_personality in ["Friendly", "Professional"] and user2.travel_personality in ["Friendly", "Professional"]:
        score += 15
        
    # Trust score influence (30 pts)
    avg_trust = (user1.trust_score + user2.trust_score) / 2
    score += (avg_trust / 100) * 30
    
    # Gender preference (50 pts - Critical for many solo travelers)
    pref1 = trip1.preferences.get('same_gender', False) if trip1.preferences else False
    pref2 = trip2.preferences.get('same_gender', False) if trip2.preferences else False
    
    if (pref1 or pref2):
        if user1.gender == user2.gender:
            score += 50
        else:
            return 0 # Incompatible if same-gender preferred but not met
    else:
        score += 30 # Neutral bonus if no strict gender preference
        
    return min(score, 100)
