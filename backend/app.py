from flask import Flask, request, jsonify
from flask_cors import CORS
from scanner import VulnerabilityScanner
import uuid

app = Flask(__name__)
CORS(app)

@app.route('/start-scan', methods=['POST'])
def start_scan():
    data = request.json
    api_url = data.get('apiUrl', '')
    scan_types = data.get('scanTypes', [])
    advanced_endpoints = data.get('advancedEndpoints', [])
    
    endpoints = []
    for ep_info in advanced_endpoints:
        endpoints.append({
            "endpoint": ep_info.get('endpoint', ''),
            "method": ep_info.get('method', 'POST'),
            "body": ep_info.get('body', {})
        })
                
    if not endpoints:
        return jsonify({"status": "error", "message": "No endpoints provided."}), 400

    scanner = VulnerabilityScanner(api_url)
    
    # Verify Target Reachability
    is_up, msg = scanner.verify_target()
    
    if not is_up:
        return jsonify({"status": "error", "message": f"Target Base URL is unreachable: {msg}"}), 400

    # Verify Endpoints (filter out 404s)
    valid_endpoints = []
    for ep_info in endpoints:
        is_valid = scanner.verify_endpoint(ep_info['endpoint'], ep_info.get('method', 'GET'), ep_info.get('body'))
        if is_valid:
            valid_endpoints.append(ep_info)
            
    if not valid_endpoints:
        return jsonify({"status": "error", "message": "None of the provided endpoints could be reached (returned 404 Not Found)."}), 400

    endpoints = valid_endpoints
    findings = []
    
    # Run tests
    for ep_info in endpoints:
        ep = ep_info['endpoint']
        method = ep_info['method']
        
        tests_to_run = [
            ('Field Fuzzing', scanner.test_field_fuzzing, {'endpoint': ep, 'method': method, 'json_body': ep_info.get('body')}),
            ('SQL Injection', scanner.test_sql_injection, {'endpoint': ep, 'method': method, 'data': ep_info.get('body')}),
            ('CORS', scanner.test_cors, {'endpoint': ep}),
            ('Rate Limiting', scanner.test_rate_limit, {'endpoint': ep, 'method': method}),
            ('Security Headers', scanner.test_security_headers, {'endpoint': ep, 'method': method}),
            ('Information Leak', scanner.test_server_leak, {'endpoint': ep, 'method': method})
        ]

        for scan_type, test_func, kwargs in tests_to_run:
            if scan_type in scan_types:
                if 'json_body' in kwargs and not kwargs['json_body']:
                    continue
                issue = test_func(**kwargs)
                
                if issue:
                    issue['id'] = str(uuid.uuid4())
                    issue['endpoint'] = ep
                    findings.append(issue)


    # Scoring Logic
    critical = len([f for f in findings if f["severity"] == "Critical"])
    high = len([f for f in findings if f["severity"] == "High"])
    medium = len([f for f in findings if f["severity"] == "Medium"])
    
    score = 100 - (critical * 20 + high * 10 + medium * 5)
    secure_score = max(0, score)
    
    return jsonify({
        "status": "success",
        "message": "Scan completed.",
        "data": {
            "apiUrl": api_url,
            "scannedEndpoints": endpoints,
            "endpointsDiscovered": len(endpoints),
            "totalVulnerabilities": len(findings),
            "criticalFindings": critical,
            "secureScore": secure_score if len(findings) > 0 else 100,
            "findings": findings
        }
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', debug=True, port=5000)

