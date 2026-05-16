import React, { useState, useEffect } from 'react';
import { Trash2, ExternalLink, Calendar, ShieldAlert, CheckCircle, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Reports = ({ setScanResult }) => {
  const [reports, setReports] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('apiSecurityReports') || '[]');
    setReports(saved);
  }, []);

  const deleteReport = (id) => {
    const updated = reports.filter(r => r.id !== id);
    setReports(updated);
    localStorage.setItem('apiSecurityReports', JSON.stringify(updated));
  };

  const viewReport = (report) => {
    setScanResult(report);
    navigate('/dashboard');
  };

  if (reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <div className="bg-gray-800/50 p-6 rounded-full mb-6">
          <Calendar size={64} className="text-gray-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">No Saved Reports</h2>
        <p className="text-gray-400 max-w-md">
          You haven't saved any scan reports yet. Run a new scan from the dashboard and click "Save Report" to keep a record of your findings.
        </p>
        <button 
          onClick={() => navigate('/')}
          className="mt-6 glow-btn"
        >
          Run New Scan
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <header className="mb-8">
        <h2 className="text-3xl font-bold text-white drop-shadow-md">Saved Reports</h2>
        <p className="text-gray-400 mt-2">View and manage your historical API security scan results.</p>
      </header>

      <div className="grid grid-cols-1 gap-4">
        {reports.map((report) => (
          <div key={report.id} className="glass-panel p-6 flex flex-col md:flex-row justify-between md:items-center gap-6 hover:border-gray-600 transition-colors">
            
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Calendar size={18} className="text-blue-400" />
                <h3 className="text-lg font-bold text-white">{report.date}</h3>
              </div>
              
              <div className="flex flex-wrap gap-6 mt-4">
                <div className="flex items-center gap-2">
                  <CheckCircle size={16} className="text-green-400" />
                  <span className="text-sm text-gray-300">Score: <span className="font-bold text-white">{report.secureScore}/100</span></span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldAlert size={16} className="text-orange-400" />
                  <span className="text-sm text-gray-300">Vulnerabilities: <span className="font-bold text-white">{report.totalVulnerabilities}</span></span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertTriangle size={16} className="text-red-400" />
                  <span className="text-sm text-gray-300">Critical: <span className="font-bold text-white">{report.criticalFindings}</span></span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 border-t border-gray-700 md:border-none pt-4 md:pt-0">
              <button 
                onClick={() => viewReport(report)}
                className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-blue-600/20 text-blue-400 border border-blue-500/30 rounded-lg hover:bg-blue-600 hover:text-white transition-colors"
              >
                <ExternalLink size={16} /> View Details
              </button>
              <button 
                onClick={() => deleteReport(report.id)}
                className="flex items-center justify-center p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                title="Delete Report"
              >
                <Trash2 size={20} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Reports;
