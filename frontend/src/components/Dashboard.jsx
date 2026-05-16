import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert, ShieldCheck, Activity, Target, AlertCircle, Save, Check } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

const Dashboard = ({ scanResult }) => {
  const [saved, setSaved] = useState(false);

  if (!scanResult) {
    return <Navigate to="/" />;
  }

  const handleSaveReport = () => {
    const existingReports = JSON.parse(localStorage.getItem('apiSecurityReports') || '[]');
    const newReport = {
      id: Date.now().toString(),
      date: new Date().toLocaleString(),
      ...scanResult
    };
    localStorage.setItem('apiSecurityReports', JSON.stringify([newReport, ...existingReports]));
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const { apiUrl, scannedEndpoints, endpointsDiscovered, totalVulnerabilities, criticalFindings, secureScore, findings } = scanResult;

  const severityData = [
    { name: 'Critical', value: findings.filter(f => f.severity === 'Critical').length, color: '#ef4444' },
    { name: 'High', value: findings.filter(f => f.severity === 'High').length, color: '#f97316' },
    { name: 'Medium', value: findings.filter(f => f.severity === 'Medium').length, color: '#eab308' },
    { name: 'Low', value: findings.filter(f => f.severity === 'Low').length, color: '#3b82f6' }
  ].filter(d => d.value > 0);

  const StatCard = ({ icon: Icon, title, value, subtitle, colorClass }) => (
    <div className="glass-panel p-6 relative overflow-hidden group">
      <div className={`absolute -right-6 -top-6 opacity-10 group-hover:opacity-20 transition-opacity ${colorClass}`}>
        <Icon size={100} />
      </div>
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-gray-400 text-sm uppercase tracking-wider mb-1">{title}</p>
          <h3 className="text-3xl font-bold text-white">{value}</h3>
        </div>
        <div className={`p-3 rounded-lg bg-gray-900/50 ${colorClass}`}>
          <Icon size={24} />
        </div>
      </div>
      <p className="text-sm text-gray-400">{subtitle}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <header className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white drop-shadow-md">Security Analysis Report</h2>
          <p className="text-gray-400 mt-2">Scan completed successfully. Review the findings below.</p>
        </div>
        <button 
          onClick={handleSaveReport}
          disabled={saved}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
            saved ? 'bg-green-600/20 text-green-400 border border-green-500/50 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.5)]'
          }`}
        >
          {saved ? <><Check size={18} /> Saved to Reports</> : <><Save size={18} /> Save Report</>}
        </button>
      </header>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={Target} title="Endpoints" value={endpointsDiscovered} 
          subtitle="Total APIs tested" colorClass="text-blue-500" 
        />
        <StatCard 
          icon={ShieldAlert} title="Vulnerabilities" value={totalVulnerabilities} 
          subtitle="Issues detected" colorClass="text-orange-500" 
        />
        <StatCard 
          icon={Activity} title="Critical" value={criticalFindings} 
          subtitle="Requires immediate action" colorClass="text-red-500" 
        />
        <StatCard 
          icon={ShieldCheck} title="Secure Score" value={`${secureScore}/100`} 
          subtitle="Overall security posture" colorClass="text-green-500" 
        />
      </div>

      {/* Target Info */}
      {(apiUrl || (scannedEndpoints && scannedEndpoints.length > 0)) && (
        <div className="glass-panel p-6 mb-6">
          <h3 className="text-xl font-bold mb-4 text-white">Target Information</h3>
          {apiUrl && (
            <div className="mb-4">
              <span className="text-gray-400 text-sm block mb-1">Base URL</span>
              <a href={apiUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline break-all font-mono">
                {apiUrl}
              </a>
            </div>
          )}
          {scannedEndpoints && scannedEndpoints.length > 0 && (
            <div>
              <span className="text-gray-400 text-sm block mb-2">Endpoints Tested</span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {scannedEndpoints.map((ep, idx) => (
                  <div key={idx} className="bg-gray-900/50 p-3 rounded border border-gray-700/50 flex items-center gap-3">
                    <span className={`text-xs font-bold px-2 py-1 rounded ${
                      ep.method === 'GET' ? 'bg-blue-500/20 text-blue-400' :
                      ep.method === 'POST' ? 'bg-green-500/20 text-green-400' :
                      ep.method === 'PUT' ? 'bg-yellow-500/20 text-yellow-400' :
                      ep.method === 'DELETE' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>{ep.method}</span>
                    <span className="text-gray-300 font-mono text-sm">{ep.endpoint}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel p-6 lg:col-span-1">
          <h3 className="text-xl font-bold mb-6 text-white">Severity Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityData}
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px' }}
                  itemStyle={{ color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-4 text-sm text-gray-400">
            {severityData.map(d => (
              <div key={d.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }}></div>
                {d.name}
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel p-6 lg:col-span-2">
          <h3 className="text-xl font-bold mb-6 text-white">Vulnerabilities by Type</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" />
                <YAxis stroke="#9ca3af" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px' }}
                  cursor={{ fill: '#374151' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {severityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Findings */}
      <div className="glass-panel overflow-hidden">
        <div className="p-6 border-b border-gray-700 flex justify-between items-center bg-gray-800/50">
          <h3 className="text-xl font-bold text-white">Detailed Findings</h3>
        </div>
        <div className="divide-y divide-gray-700/50">
          {findings.map((finding) => (
            <div key={finding.id} className="p-6 hover:bg-gray-800/30 transition-colors">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-4 gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                      finding.severity === 'Critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                      finding.severity === 'High' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' :
                      'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                    }`}>
                      {finding.severity}
                    </span>
                    <span className="text-lg font-semibold text-white">{finding.issue}</span>
                  </div>
                  <code className="text-sm text-blue-400 bg-blue-900/20 px-2 py-1 rounded">
                    {finding.endpoint}
                  </code>
                </div>
                <div className="px-4 py-2 bg-gray-900 rounded-lg text-sm text-gray-400">
                  Status: <span className="text-red-400 font-semibold">{finding.status}</span>
                </div>
              </div>
              
              <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700/50 mt-4">
                <div className="flex items-start gap-3">
                  <div className="mt-1 text-blue-400">
                    <AlertCircle size={20} />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-300 mb-1">Description & Recommendation</h4>
                    <p className="text-gray-400 text-sm leading-relaxed">{finding.ai_explanation || finding.explanation}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
