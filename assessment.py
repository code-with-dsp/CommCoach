from flask import Blueprint, request, jsonify
from db import assessments_collection, users_collection
from bson import ObjectId
from datetime import datetime

assessment_bp = Blueprint('assessment', __name__, url_prefix='/api/assessment')

@assessment_bp.route('/save', methods=['POST'])
def save_assessment():
    """Save assessment results for a user"""
    data = request.get_json()
    
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    user_id = data.get('user_id')
    topic = data.get('topic')
    result = data.get('result')  # The assessment result from evaluate endpoint
    
    if not user_id or not topic or not result:
        return jsonify({'error': 'user_id, topic, and result are required'}), 400
    
    # Verify user exists
    try:
        user = users_collection.find_one({'_id': ObjectId(user_id)})
        if not user:
            return jsonify({'error': 'User not found'}), 404
    except:
        return jsonify({'error': 'Invalid user_id'}), 400
    
    # Save assessment
    assessment = {
        'user_id': ObjectId(user_id),
        'topic': topic,
        'result': result,
        'created_at': datetime.utcnow()
    }
    
    result_doc = assessments_collection.insert_one(assessment)
    
    return jsonify({
        'message': 'Assessment saved successfully',
        'assessment_id': str(result_doc.inserted_id)
    }), 201

@assessment_bp.route('/progress/<user_id>', methods=['GET'])
def get_progress(user_id):
    """Get assessment progress and improvements for a user"""
    try:
        user_obj_id = ObjectId(user_id)
    except:
        return jsonify({'error': 'Invalid user_id'}), 400
    
    # Verify user exists
    user = users_collection.find_one({'_id': user_obj_id})
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # Get all assessments for user
    assessments = list(assessments_collection.find({'user_id': user_obj_id}).sort('created_at', -1))
    
    # Convert ObjectId to string for JSON serialization
    for assessment in assessments:
        assessment['_id'] = str(assessment['_id'])
        assessment['user_id'] = str(assessment['user_id'])
        assessment['created_at'] = assessment['created_at'].isoformat()
    
    # Calculate improvements (simple aggregation)
    total_assessments = len(assessments)
    improvements = {
        'total_assessments': total_assessments,
        'assessments': assessments,
        'summary': 'Keep practicing to improve your speaking skills'
    }
    
    # Add specific improvements based on assessment results
    if assessments:
        latest = assessments[0]['result']
        if isinstance(latest, dict):
            improvements['latest_assessment'] = latest
            # Extract improvement suggestions if available
            if 'improvements' in latest:
                improvements['improvement_areas'] = latest['improvements']
    
    return jsonify({
        'username': user['username'],
        'progress': improvements
    }), 200

@assessment_bp.route('/history/<user_id>', methods=['GET'])
def get_history(user_id):
    """Get detailed history of all assessments"""
    try:
        user_obj_id = ObjectId(user_id)
    except:
        return jsonify({'error': 'Invalid user_id'}), 400
    
    # Verify user exists
    user = users_collection.find_one({'_id': user_obj_id})
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    # Get all assessments for user with pagination
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 10, type=int)
    skip = (page - 1) * limit
    
    assessments = list(assessments_collection.find({'user_id': user_obj_id})
                      .sort('created_at', -1)
                      .skip(skip)
                      .limit(limit))
    
    total = assessments_collection.count_documents({'user_id': user_obj_id})
    
    # Convert ObjectId to string for JSON serialization
    for assessment in assessments:
        assessment['_id'] = str(assessment['_id'])
        assessment['user_id'] = str(assessment['user_id'])
        assessment['created_at'] = assessment['created_at'].isoformat()
    
    return jsonify({
        'assessments': assessments,
        'total': total,
        'page': page,
        'limit': limit
    }), 200
