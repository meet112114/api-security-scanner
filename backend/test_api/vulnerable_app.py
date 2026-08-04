from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
# Simulate a wildcard CORS issue for /api/data
CORS(app, resources={r"/api/data": {"origins": "*"}})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json or {}
    email = data.get('email', '')
    password = data.get('password', '')
    
    if "' OR 1=1" in email or "' OR 'a'='a" in email:
        return "sqlite3.OperationalError: near 'sql syntax'", 500
        
    if email == "test@gmail.com" and password == "123":
        return jsonify({"token": "fake-jwt-token"}), 200
    
    return jsonify({"error": "Invalid credentials"}), 401

@app.route('/api/register', methods=['POST'])
def register():
    # 2. Missing Field Validation Vulnerability Simulation (Fuzzing target)
    data = request.json
    if not data:
        return jsonify({"error": "No JSON"}), 400
        
    # If the scanner removes 'email', it crashes with a 500 because we don't handle KeyError
    email = data['email']  # Will throw KeyError (500) if omitted
    password = data['password']
    
    return jsonify({"message": f"User {email.lower()} created!"}), 201

@app.route('/api/data', methods=['GET', 'OPTIONS'])
def get_data():
    # 3. CORS is open to '*' (Configured above)
    return jsonify({"secret_data": "This is sensitive!"}), 200

@app.route('/api/public', methods=['GET'])
def public_endpoint():
    # 4. No Rate Limiting
    return jsonify({"message": "Public data"}), 200

@app.after_request
def add_vulnerable_headers(response):
    # 5. Missing Security Headers (Implicitly missing CSP, HSTS, X-Content-Type-Options)
    
    # 6. Technology Stack Leak
    response.headers['Server'] = 'Vulnerable-Flask-Server/1.0'
    response.headers['X-Powered-By'] = 'Express'
    return response

if __name__ == '__main__':
    # Run on a different port than our scanner backend
    app.run(host='0.0.0.0', port=5001, debug=True)
