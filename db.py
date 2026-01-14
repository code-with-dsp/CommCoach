from pymongo import MongoClient
from dotenv import load_dotenv
import os

load_dotenv()

MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://localhost:27017/asr_db')

try:
    client = MongoClient(MONGODB_URI)
    db = client.asr_db
    users_collection = db.users
    assessments_collection = db.assessments
    print("Connected to MongoDB")
except Exception as e:
    print(f"Failed to connect to MongoDB: {e}")

def create_indexes():
    """Create indexes for better query performance"""
    users_collection.create_index('username', unique=True)
    assessments_collection.create_index('user_id')
