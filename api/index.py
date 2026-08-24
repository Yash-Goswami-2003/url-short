import sys
import os

# Ensure root directory is in Python path for Vercel serverless functions
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import app
