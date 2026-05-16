import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Shield, LayoutDashboard, Activity, FileText, Database } from 'lucide-react';
import Dashboard from './components/Dashboard';
import AdvancedScan from './components/AdvancedScan';
import Reports from './components/Reports';

const queryClient = new QueryClient();

function App() {
  const [scanResult, setScanResult] = useState(null);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <div className="min-h-screen bg-gray-900 flex text-gray-100">
          {/* Sidebar */}
          <aside className="w-64 glass-panel m-4 flex flex-col p-4 rounded-xl hidden md:flex">
            <div className="flex items-center gap-3 mb-8 px-2 mt-4 text-blue-400">
              <Shield size={32} className="drop-shadow-[0_0_10px_rgba(59,130,246,0.8)]" />
              <h1 className="text-xl font-bold tracking-wider uppercase">API Sec Scan</h1>
            </div>
            <nav className="flex flex-col gap-2">
              <Link to="/" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700 transition-colors">
                <Database size={20} />
                <span>Deep Scan</span>
              </Link>
              <Link to="/dashboard" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700 transition-colors">
                <LayoutDashboard size={20} />
                <span>Dashboard</span>
              </Link>
              <Link to="/reports" className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-700 transition-colors">
                <FileText size={20} />
                <span>Reports</span>
              </Link>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 p-4 overflow-y-auto">
            <div className="max-w-6xl mx-auto">
              <Routes>
                <Route path="/" element={<AdvancedScan onScanComplete={setScanResult} />} />
                <Route path="/dashboard" element={<Dashboard scanResult={scanResult} />} />
                <Route path="/reports" element={<Reports setScanResult={setScanResult} />} />
              </Routes>
            </div>
          </main>
        </div>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
