import os
import random
import string
import re
from urllib.parse import urlparse
from dotenv import load_dotenv
from flask import Flask, request, jsonify, redirect, render_template, abort
from models import db, URL

# Load environment variables
basedir = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(basedir, '.env'))

app = Flask(
    __name__,
    template_folder=os.path.join(basedir, 'templates'),
    static_folder=os.path.join(basedir, 'static'),
    static_url_path='/static'
)

# Secret key configuration
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'url-shortener-supabase-secret-key')

# Default Supabase PostgreSQL connection string
DEFAULT_DB_URL = "postgresql://postgres.kclnlmuhlwuvjwwqzobb:url%40123%40%232d@aws-0-ap-southeast-2.pooler.supabase.com:5432/postgres"
db_url = os.getenv('DATABASE_URL', DEFAULT_DB_URL)

# Handle legacy postgres:// prefix if provided
if db_url.startswith('postgres://'):
    db_url = db_url.replace('postgres://', 'postgresql://', 1)

app.config['SQLALCHEMY_DATABASE_URI'] = db_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    "pool_pre_ping": True,
    "pool_recycle": 300,
}

# Initialize database with app
db.init_app(app)

# Ensure database tables exist in Supabase
with app.app_context():
    try:
        db.create_all()
    except Exception as e:
        print(f"Notice: Table init check: {e}")


def is_valid_url(url_string: str) -> bool:
    """Validates that a string has a valid URL structure."""
    if not url_string:
        return False
    try:
        result = urlparse(url_string)
        return all([result.scheme in ('http', 'https'), result.netloc])
    except Exception:
        return False


def normalize_url(url_string: str) -> str:
    """Ensures URL starts with http:// or https://."""
    url_string = url_string.strip()
    if not url_string.startswith(('http://', 'https://')):
        url_string = f"https://{url_string}"
    return url_string


def generate_short_code(length=6) -> str:
    """Generates a random unique alphanumeric short code."""
    characters = string.ascii_letters + string.digits
    for _ in range(15):
        code = ''.join(random.choices(characters, k=length))
        if not URL.query.filter_by(short_code=code).first():
            return code
    raise RuntimeError("Failed to generate a unique short code. Try again.")


# -------------------------------------------------------------
# Frontend Routes
# -------------------------------------------------------------

@app.route('/')
def index():
    """Renders the minimalistic URL shortener dashboard."""
    return render_template('index.html')


# -------------------------------------------------------------
# API Endpoints
# -------------------------------------------------------------

@app.route('/api/shorten', methods=['POST'])
def shorten_url():
    """
    Creates a new shortened URL and saves directly to Supabase.
    Request body: { "url": "https://example.com", "custom_code": "optional" }
    """
    data = request.get_json(silent=True) or {}
    raw_url = data.get('url', '').strip()
    custom_code = data.get('custom_code', '').strip()

    if not raw_url:
        return jsonify({'error': 'URL is required.'}), 400

    target_url = normalize_url(raw_url)
    if not is_valid_url(target_url):
        return jsonify({'error': 'Invalid URL format. Please enter a valid web address.'}), 400

    # Custom slug handling: prefix + unique random ID
    if custom_code:
        # Strip leading/trailing slashes and sanitize
        cleaned_slug = re.sub(r'[^a-zA-Z0-9_-]', '-', custom_code.strip('/')).strip('-')
        if not cleaned_slug or len(cleaned_slug) < 2:
            return jsonify({
                'error': 'Custom slug must be at least 2 alphanumeric characters.'
            }), 400
        
        # Limit slug prefix length to 25 chars
        cleaned_slug = cleaned_slug[:25]
        
        # Append unique random ID suffix (e.g. slug-a8Kx92)
        characters = string.ascii_letters + string.digits
        for _ in range(15):
            suffix = ''.join(random.choices(characters, k=5))
            code = f"{cleaned_slug}-{suffix}"
            if not URL.query.filter_by(short_code=code).first():
                break
        else:
            return jsonify({'error': 'Failed to generate a unique link. Please try again.'}), 500
    else:
        try:
            code = generate_short_code()
        except RuntimeError as e:
            return jsonify({'error': str(e)}), 500

    new_url = URL(original_url=target_url, short_code=code)
    db.session.add(new_url)
    db.session.commit()

    base_url = request.host_url.rstrip('/')
    return jsonify({
        'message': 'URL shortened successfully!',
        'id': new_url.id,
        'short_code': new_url.short_code,
        'short_url': f"{base_url}/{new_url.short_code}",
        'original_url': new_url.original_url,
        'clicks': new_url.clicks,
        'created_at': new_url.created_at.isoformat()
    }), 201


@app.route('/api/stats/<short_code>', methods=['GET'])
def get_url_stats(short_code):
    """Returns metadata for a specific short code."""
    url = URL.query.filter_by(short_code=short_code).first()
    if not url:
        return jsonify({'error': 'Short URL not found.'}), 404

    base_url = request.host_url.rstrip('/')
    return jsonify(url.to_dict(base_url=base_url)), 200


# -------------------------------------------------------------
# Redirect Route
# -------------------------------------------------------------

@app.route('/<short_code>', methods=['GET'])
def redirect_to_original(short_code):
    """
    Redirects short code to target original URL and increments click counter.
    """
    if short_code in ('favicon.ico', 'static', 'api'):
        abort(404)

    url = URL.query.filter_by(short_code=short_code).first()
    if not url:
        return render_template('404.html', short_code=short_code), 404

    # Increment click counter in Supabase
    url.clicks += 1
    db.session.commit()

    return redirect(url.original_url, code=302)


# -------------------------------------------------------------
# Error Handlers
# -------------------------------------------------------------

@app.errorhandler(404)
def not_found_error(error):
    if request.path.startswith('/api/'):
        return jsonify({'error': 'Resource not found'}), 404
    return render_template('404.html'), 404


@app.errorhandler(500)
def internal_error(error):
    db.session.rollback()
    if request.path.startswith('/api/'):
        return jsonify({'error': 'Internal server error'}), 500
    return "<h1>500 Internal Server Error</h1>", 500


if __name__ == '__main__':
    port = int(os.getenv('PORT', 5001))
    debug = os.getenv('FLASK_DEBUG', 'True').lower() in ('true', '1', 't')
    print(f"🚀 URL Shortener running at http://127.0.0.1:{port}")
    print(f"💾 Connected to Supabase PostgreSQL")
    app.run(host='0.0.0.0', port=port, debug=debug)
