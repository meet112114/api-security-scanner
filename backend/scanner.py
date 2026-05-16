import requests
import time
import jwt
from urllib.parse import urlparse, urljoin
from bs4 import BeautifulSoup
import json



class VulnerabilityScanner:
    def __init__(self, base_url, auth_headers=None):
        # Fix IPv6 resolution delay on Windows for localhost
        if "localhost" in base_url:
            base_url = base_url.replace("localhost", "127.0.0.1")
            
        self.base_url = base_url.rstrip('/')
        self.headers = auth_headers or {}
        
        # Use a session for connection pooling (much faster)
        self.session = requests.Session()
        self.session.headers.update(self.headers)

    def _build_url(self, endpoint):
        if not endpoint.startswith('/'):
            endpoint = '/' + endpoint
        return self.base_url + endpoint

    def verify_target(self):
        try:
            self.session.get(self.base_url, timeout=5)
            return True, "Target is reachable"
        except requests.exceptions.RequestException as e:
            return False, f"Target unreachable: {str(e)}"

    def verify_endpoint(self, endpoint, method="GET", json_body=None):
        url = self._build_url(endpoint)
        try:
            if method.upper() == "POST":
                res = self.session.post(url, json=json_body, timeout=5)
            elif method.upper() == "PUT":
                res = self.session.put(url, json=json_body, timeout=5)
            elif method.upper() == "DELETE":
                res = self.session.delete(url, timeout=5)
            else:
                res = self.session.get(url, timeout=5)
            
            if res.status_code == 404:
                return False
            return True
        except:
            return False

    def test_sql_injection(self, endpoint, method="GET", params=None, data=None):
        url = self._build_url(endpoint)
        payloads = ["' OR 1=1 --", "' OR 'a'='a", "\"; DROP TABLE users;--"]
        
        for payload in payloads:
            test_data = data.copy() if data else {}
            test_params = params.copy() if params else {}
            
            injected = False
            if test_data and isinstance(test_data, dict):
                for k in test_data:
                    if isinstance(test_data[k], str):
                        test_data[k] = payload
                        injected = True
                        break
            
            if not injected and test_params and isinstance(test_params, dict):
                for k in test_params:
                    test_params[k] = payload
                    injected = True
                    break
                    
            if not injected:
                test_params['id'] = payload

            try:
                if method.upper() == "POST":
                    response = self.session.post(url, json=test_data, params=test_params, timeout=5)
                else:
                    response = self.session.get(url, params=test_params, timeout=5)
                
                content = response.text.lower()
                error_signatures = ["sql syntax", "mysql_fetch_array", "ora-", "postgresql query failed"]
                
                if any(sig in content for sig in error_signatures) or response.status_code == 500:
                    return {
                        "issue": "SQL Injection",
                        "severity": "Critical",
                        "status": "Vulnerable",
                        "ai_explanation": "Attackers may bypass login or access unauthorized data using malicious SQL queries. Use parameterized queries and ORM validation."
                    }
            except:
                pass
        return None

    def test_cors(self, endpoint):
        url = self._build_url(endpoint)
        try:
            headers = {'Origin': 'http://evil.com'}
            response = self.session.options(url, headers=headers, timeout=5)
            
            allow_origin = response.headers.get('Access-Control-Allow-Origin', '')
            if allow_origin == '*' or allow_origin == 'http://evil.com':
                return {
                    "issue": "Weak CORS",
                    "severity": "Medium",
                    "status": "Vulnerable",
                    "ai_explanation": f"Access-Control-Allow-Origin is set to '{allow_origin}'. This can allow any origin to access sensitive data."
                }
        except:
            pass
        return None

    def test_rate_limit(self, endpoint, method="GET"):
        url = self._build_url(endpoint)
        try:
            success_count = 0
            for i in range(20):
                if method.upper() == "POST":
                    res = self.session.post(url, timeout=2)
                else:
                    res = self.session.get(url, timeout=2)
                
                if res.status_code == 429:
                    return None
                if res.status_code < 400:
                    success_count += 1
                    
            if success_count > 18:
                return {
                    "issue": "No Rate Limiting",
                    "severity": "High",
                    "status": "Vulnerable",
                    "ai_explanation": "The endpoint does not throttle rapid requests, making it vulnerable to DoS attacks and brute-forcing."
                }
        except:
            pass
        return None

    def test_security_headers(self, endpoint, method="GET"):
        url = self._build_url(endpoint)
        try:
            if method.upper() == "POST":
                res = self.session.post(url, timeout=5)
            else:
                res = self.session.get(url, timeout=5)
                
            missing_headers = []
            if 'Strict-Transport-Security' not in res.headers:
                missing_headers.append('HSTS')
            if 'X-Content-Type-Options' not in res.headers:
                missing_headers.append('X-Content-Type-Options')
            if 'Content-Security-Policy' not in res.headers:
                missing_headers.append('CSP')
                
            if missing_headers:
                return {
                    "issue": "Missing Security Headers",
                    "severity": "Low",
                    "status": "Vulnerable",
                    "ai_explanation": f"The response is missing important security headers: {', '.join(missing_headers)}. This increases exposure to XSS, MIME-sniffing, and downgrade attacks."
                }
        except:
            pass
        return None

    def test_server_leak(self, endpoint, method="GET"):
        url = self._build_url(endpoint)
        try:
            res = self.session.get(url, timeout=5)
            server_header = res.headers.get('Server', '')
            powered_by = res.headers.get('X-Powered-By', '')
            
            if server_header or powered_by:
                leak = server_header or powered_by
                return {
                    "issue": "Technology Stack Leak",
                    "severity": "Low",
                    "status": "Vulnerable",
                    "ai_explanation": f"The server explicitly identifies itself as '{leak}'. This information can help attackers tailor specific exploits against your stack."
                }
        except:
            pass
        return None

    def test_field_fuzzing(self, endpoint, method, json_body):
        if not json_body or not isinstance(json_body, dict):
            return None
            
        url = self._build_url(endpoint)
        
        try:
            if method.upper() == "POST":
                res = self.session.post(url, json=json_body, timeout=5)
            elif method.upper() == "PUT":
                res = self.session.put(url, json=json_body, timeout=5)
            else:
                return None
                
            baseline_status = res.status_code
        except:
            return None

        for key in list(json_body.keys()):
            fuzzed_body = json_body.copy()
            del fuzzed_body[key]
            
            try:
                if method.upper() == "POST":
                    fuzz_res = self.session.post(url, json=fuzzed_body, timeout=5)
                else:
                    fuzz_res = self.session.put(url, json=fuzzed_body, timeout=5)
                
                if fuzz_res.status_code == 500:
                    return {
                        "issue": "Missing Field Validation",
                        "severity": "Medium",
                        "status": "Vulnerable",
                        "ai_explanation": f"Omitting the '{key}' field from the request body resulted in a 500 Internal Server Error instead of a 400 Bad Request. This indicates improper error handling and lack of validation logic."
                    }
                
                if fuzz_res.status_code in [200, 201] and baseline_status in [200, 201]:
                    return {
                        "issue": "Optional Field Acceptance",
                        "severity": "Low",
                        "status": "Vulnerable",
                        "ai_explanation": f"The request succeeded even when the '{key}' field was omitted. Ensure this is expected behavior and not a Mass Assignment or Authorization bypass."
                    }
            except:
                pass
                
        return None
