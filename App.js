import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Activity, 
  AlertTriangle, 
  TrendingUp, 
  Camera, 
  Clock,
  ShieldCheck,
  LayoutDashboard
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import axios from 'axios';

const API_BASE = "http://localhost:8000";
const WS_BASE = "ws://localhost:8000";

function App() {
  const [metrics, setMetrics] = useState({
    total_people: 0,
    density: 0,
    risk_level: 'SAFE',
    prediction_10m: 0,
    ai_confidence: 0,
    active_cameras: 0
  });
  const [history, setHistory] = useState([]);
  const [realtimeConnection, setRealtimeConnection] = useState('connecting');

  useEffect(() => {
    // Initial fetch
    fetchMetrics();
    fetchHistory();

    // WebSocket Connection
    const ws = new WebSocket(`${WS_BASE}/ws/live/1`);
    
    ws.onopen = () => setRealtimeConnection('connected');
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === 'CROWD_UPDATE') {
        setMetrics(prev => ({
          ...prev,
          total_people: msg.data.count,
          density: msg.data.density
        }));
      }
    };
    ws.onclose = () => setRealtimeConnection('disconnected');

    return () => ws.close();
  }, []);

  const fetchMetrics = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/dashboard/metrics/1`);
      setMetrics(res.data);
    } catch (err) {
      console.error("Failed to fetch metrics", err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_BASE}/api/dashboard/historical/1`);
      setHistory(res.data);
    } catch (err) {
      console.error("Failed to fetch history", err);
    }
  };

  const getRiskColor = (level) => {
    switch(level) {
      case 'CRITICAL': return 'text-red-500 bg-red-50 border-red-200';
      case 'HIGH': return 'text-orange-500 bg-orange-50 border-orange-200';
      case 'WARNING': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default: return 'text-green-500 bg-green-50 border-green-200';
    }
  };

  const StatCard = ({ title, value, unit, icon: Icon, colorClass }) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2 rounded-lg ${colorClass || 'bg-blue-50 text-blue-600'}`}>
          <Icon size={20} />
        </div>
        <span className="text-xs font-medium text-slate-400 uppercase tracking-tighter">Live</span>
      </div>
      <h3 className="text-slate-500 text-sm font-medium">{title}</h3>
      <div className="flex items-baseline gap-1 mt-1">
        <span className="text-2xl font-bold text-slate-900">{value}</span>
        {unit && <span className="text-slate-400 text-sm font-normal">{unit}</span>}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 px-8 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-brand-accent rounded flex items-center justify-center text-white">
              <ShieldCheck size={20} />
            </div>
            <span className="text-xl font-bold tracking-tight">CrowdWatch <span className="text-brand-accent">AI</span></span>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${realtimeConnection === 'connected' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
              <span className="text-sm font-medium text-slate-600 capitalize">{realtimeConnection}</span>
            </div>
            <button className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
              System Admin
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-8 py-8">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Station Monitoring</h1>
            <p className="text-slate-500">Real-time crowd analysis for Grand Central Terminal</p>
          </div>
          <div className={`px-4 py-2 rounded-lg border flex items-center gap-2 font-bold ${getRiskColor(metrics.risk_level)}`}>
            <AlertTriangle size={18} />
            RISK LEVEL: {metrics.risk_level}
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard title="Crowd Count" value={metrics.total_people} unit="people" icon={Users} />
          <StatCard title="Density Index" value={metrics.density} unit="p/m²" icon={Activity} />
          <StatCard title="AI Confidence" value={metrics.ai_confidence} unit="%" icon={ShieldCheck} />
          <StatCard title="10min Forecast" value={metrics.prediction_10m > 0 ? `+${metrics.prediction_10m}` : metrics.prediction_10m} unit="%" icon={TrendingUp} colorClass="bg-purple-50 text-purple-600" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chart */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Clock size={20} className="text-slate-400" />
                Crowd Trends (24h)
              </h2>
            </div>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Area type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Camera Feed Mockup */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Camera size={20} className="text-slate-400" />
                Live AI Feed
              </h2>
              <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden relative group cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=800&q=80" 
                  alt="Live Stream" 
                  className="w-full h-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col justify-end p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-white text-sm font-bold flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                      PLATFORM_04
                    </span>
                    <span className="text-white/80 text-xs">94.2 FPS</span>
                  </div>
                </div>
                {/* Simulated AI Bounding Boxes overlay */}
                <div className="absolute top-10 left-10 w-12 h-20 border-2 border-green-400 rounded-sm"></div>
                <div className="absolute top-20 right-20 w-10 h-16 border-2 border-green-400 rounded-sm"></div>
                <div className="absolute bottom-16 left-32 w-14 h-24 border-2 border-yellow-400 rounded-sm"></div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span>Active Channels: {metrics.active_cameras}</span>
                <span className="hover:text-brand-accent underline cursor-pointer">View Multi-cam</span>
              </div>
            </div>

            <div className="bg-brand-dark text-white p-6 rounded-xl shadow-lg shadow-blue-900/10">
              <h3 className="font-bold flex items-center gap-2 mb-2">
                <LayoutDashboard size={18} />
                Quick Action
              </h3>
              <p className="text-slate-400 text-sm mb-4">Immediate measures for status: {metrics.risk_level}</p>
              <button className="w-full bg-white/10 hover:bg-white/20 text-white font-medium py-2 rounded-lg transition-colors border border-white/10">
                Broadast Safety Note
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
