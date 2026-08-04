import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Scan, AlertCircle } from 'lucide-react';

const ScanForm = ({ onScanComplete }) => {
  const [apiUrl, setApiUrl] = useState('');
  const [discoveryMethod, setDiscoveryMethod] = useState('crawler'); // swagger, crawler, manual
  const [manualEndpoints, setManualEndpoints] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleScan = async (e) => {
    e.preventDefault();
    if (!apiUrl) {
      setError('Please enter a valid Target API URL');
      return;
    }

    if (discoveryMethod === 'manual' && !manualEndpoints) {
        setError('Please enter at least one endpoint');
        return;
    }

    setLoading(true);
    setError('');
    
    try {
      const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await axios.post(`${backendUrl}/start-scan`, {
        apiUrl: apiUrl,
        discoveryMethod,
        manualEndpoints: discoveryMethod === 'manual' ? manualEndpoints.split(',').map(e => e.trim()) : [],
        scanTypes: ['SQL Injection', 'CORS', 'Rate Limiting', 'JWT Analysis', 'Security Headers', 'Information Leak']
      });
      
      onScanComplete(response.data.data);
      navigate('/dashboard');
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to connect to the backend scanner. Ensure it is running.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center h-[calc(100vh-2rem)]">
      <div className="glass-panel p-8 w-full max-w-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>
        
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold mb-2 text-white drop-shadow-md">Initiate Security Scan</h2>
          <p className="text-gray-400">Enter your API endpoint or Swagger documentation URL to begin.</p>
        </div>

        <form onSubmit={handleScan} className="space-y-6">
          <div className="flex flex-wrap gap-4 mb-4">
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input type="radio" value="crawler" checked={discoveryMethod === 'crawler'} onChange={() => setDiscoveryMethod('crawler')} className="text-blue-500 bg-gray-800" />
              Base URL Crawler
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input type="radio" value="swagger" checked={discoveryMethod === 'swagger'} onChange={() => setDiscoveryMethod('swagger')} className="text-blue-500 bg-gray-800" />
              Swagger/OpenAPI URL
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-300">
              <input type="radio" value="manual" checked={discoveryMethod === 'manual'} onChange={() => setDiscoveryMethod('manual')} className="text-blue-500 bg-gray-800" />
              Manual Endpoints
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {discoveryMethod === 'swagger' ? 'Swagger/OpenAPI URL' : 'Target Base URL'}
            </label>
            <input 
              type="url" 
              className="w-full bg-gray-900 border border-gray-700 rounded-lg p-4 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder-gray-600"
              placeholder="https://api.example.com"
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
            />
          </div>

          {discoveryMethod === 'manual' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Endpoints (comma separated)</label>
              <textarea 
                className="w-full bg-gray-900 border border-gray-700 rounded-lg p-4 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all placeholder-gray-600"
                placeholder="/login, /api/users, /admin"
                value={manualEndpoints}
                onChange={(e) => setManualEndpoints(e.target.value)}
                rows={3}
              />
            </div>
          )}

          {error && (
            <div className="bg-red-900/50 border border-red-500 text-red-200 p-3 rounded-lg flex items-center gap-2">
              <AlertCircle size={18} />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-6">
            {['SQL Injection', 'NoSQL Injection', 'CORS', 'Rate Limiting', 'JWT Analysis', 'Security Headers', 'Information Leak'].map(type => (
              <label key={type} className="flex items-center space-x-2 cursor-pointer bg-gray-900/50 p-2 rounded-lg border border-gray-700 hover:bg-gray-800 transition">
                <input type="checkbox" defaultChecked className="form-checkbox text-blue-500 rounded bg-gray-800 border-gray-600 focus:ring-blue-500" />
                <span className="text-sm text-gray-300">{type}</span>
              </label>
            ))}
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full glow-btn flex items-center justify-center gap-3 py-4 text-lg"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
            ) : (
              <>
                <Scan size={24} />
                Start Analysis
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ScanForm;
