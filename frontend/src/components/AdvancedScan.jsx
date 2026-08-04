import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Scan, AlertCircle, Plus, Trash2 } from 'lucide-react';

const AdvancedScan = ({ onScanComplete }) => {
  const [apiUrl, setApiUrl] = useState('');
  const [endpoints, setEndpoints] = useState([{ path: '/login', method: 'POST', body: '{\n  "email": "test@gmail.com",\n  "password": "123"\n}' }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [testName, setTestName] = useState('');
  const [savedTests, setSavedTests] = useState([]);
  const navigate = useNavigate();

  React.useEffect(() => {
    const tests = JSON.parse(localStorage.getItem('apiSecuritySavedTests') || '[]');
    setSavedTests(tests);
  }, []);

  const handleSaveTest = () => {
    if (!apiUrl) {
      setError('Please enter a Target Base URL to save the test.');
      return;
    }
    const name = testName || `Test - ${new Date().toLocaleDateString()}`;
    const newTest = {
      id: Date.now().toString(),
      name,
      apiUrl,
      endpoints
    };
    const updatedTests = [...savedTests, newTest];
    setSavedTests(updatedTests);
    localStorage.setItem('apiSecuritySavedTests', JSON.stringify(updatedTests));
    setTestName('');
    alert('Test saved successfully!');
  };

  const handleLoadTest = (e) => {
    const testId = e.target.value;
    if (!testId) return;
    const test = savedTests.find(t => t.id === testId);
    if (test) {
      setApiUrl(test.apiUrl);
      setEndpoints(test.endpoints);
    }
  };

  const addEndpoint = () => {
    setEndpoints([...endpoints, { path: '', method: 'POST', body: '{}' }]);
  };

  const updateEndpoint = (index, field, value) => {
    const newEndpoints = [...endpoints];
    newEndpoints[index][field] = value;
    setEndpoints(newEndpoints);
  };

  const removeEndpoint = (index) => {
    setEndpoints(endpoints.filter((_, i) => i !== index));
  };

  const handleScan = async (e) => {
    e.preventDefault();
    if (!apiUrl) {
      setError('Please enter a valid Target Base URL');
      return;
    }
    
    // Validate JSON bodies
    const formattedEndpoints = [];
    for (let ep of endpoints) {
      if (!ep.path) {
        setError('All endpoints must have a path.');
        return;
      }
      try {
        const parsedBody = JSON.parse(ep.body || '{}');
        formattedEndpoints.push({ endpoint: ep.path, method: ep.method, body: parsedBody });
      } catch (err) {
        setError(`Invalid JSON for endpoint ${ep.path}`);
        return;
      }
    }

    setLoading(true);
    setError('');
    
    try {
      const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await axios.post(`${backendUrl}/start-scan`, {
        apiUrl: apiUrl,
        discoveryMethod: 'advanced',
        advancedEndpoints: formattedEndpoints,
        scanTypes: ['Field Fuzzing', 'SQL Injection', 'Rate Limiting', 'Security Headers', 'CORS', 'Information Leak']
      });
      
      onScanComplete(response.data.data);
      navigate('/dashboard');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to connect to the backend scanner.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-10">
      <div className="glass-panel p-8 w-full max-w-4xl mx-auto relative overflow-hidden mt-6">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-red-500"></div>
        
        <div className="mb-8 border-b border-gray-700 pb-4">
          <h2 className="text-3xl font-bold mb-2 text-white drop-shadow-md">Deep Payload Scan (Fuzzing)</h2>
          <p className="text-gray-400">Provide detailed JSON payloads per endpoint. The scanner will systematically omit fields to test validation and error handling.</p>
        </div>

        <form onSubmit={handleScan} className="space-y-6">
          <div className="flex gap-4 mb-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-300 mb-2">Load Saved Test</label>
              <select 
                onChange={handleLoadTest}
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-3 text-white outline-none"
                defaultValue=""
              >
                <option value="" disabled>Select a saved test...</option>
                {savedTests.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 flex items-end gap-2">
              <input 
                type="text" 
                placeholder="Test Name (to save)" 
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
                className="flex-1 bg-gray-900 border border-gray-700 rounded-lg p-3 text-white outline-none"
              />
              <button 
                type="button" 
                onClick={handleSaveTest}
                className="bg-gray-700 hover:bg-gray-600 text-white p-3 rounded-lg font-medium transition whitespace-nowrap"
              >
                Save Test
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Target Base URL</label>
            <input 
              type="url" 
              className="w-full bg-gray-900 border border-gray-700 rounded-lg p-4 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder-gray-600"
              placeholder="https://api.example.com"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              required
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-200">Endpoint Payloads</h3>
            {endpoints.map((ep, index) => (
              <div key={index} className="bg-gray-900/50 p-4 rounded-xl border border-gray-700 relative group transition hover:border-gray-500">
                {endpoints.length > 1 && (
                  <button 
                    type="button" 
                    onClick={() => removeEndpoint(index)}
                    className="absolute top-4 right-4 text-gray-500 hover:text-red-400 transition"
                  >
                    <Trash2 size={20} />
                  </button>
                )}
                
                <div className="flex gap-4 mb-4 pr-10">
                  <div className="w-1/3">
                    <label className="block text-xs font-medium text-gray-400 mb-1">Method</label>
                    <select 
                      value={ep.method}
                      onChange={(e) => updateEndpoint(index, 'method', e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white outline-none"
                    >
                      <option>GET</option>
                      <option>POST</option>
                      <option>PUT</option>
                      <option>PATCH</option>
                      <option>DELETE</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-400 mb-1">Endpoint Path</label>
                    <input 
                      type="text" 
                      value={ep.path}
                      onChange={(e) => updateEndpoint(index, 'path', e.target.value)}
                      placeholder="/api/login"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white outline-none"
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">JSON Body</label>
                  <textarea 
                    value={ep.body}
                    onChange={(e) => updateEndpoint(index, 'body', e.target.value)}
                    rows={4}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white outline-none font-mono text-sm"
                  />
                </div>
              </div>
            ))}
            
            <button 
              type="button" 
              onClick={addEndpoint}
              className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-semibold py-2 px-4 rounded-lg border border-dashed border-blue-500/30 hover:bg-blue-500/10 transition w-full justify-center"
            >
              <Plus size={16} /> Add Another Endpoint
            </button>
          </div>

          {error && (
            <div className="bg-red-900/50 border border-red-500 text-red-200 p-3 rounded-lg flex items-center gap-2">
              <AlertCircle size={18} />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full glow-btn flex items-center justify-center gap-3 py-4 text-lg bg-purple-600 hover:bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)]"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
            ) : (
              <>
                <Scan size={24} />
                Start Deep Scan
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdvancedScan;
