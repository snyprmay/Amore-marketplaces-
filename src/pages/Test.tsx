import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { 
  Users, ShoppingBag, MessageSquare, Sparkles, Shield, ChevronRight, CheckCircle2, 
  Terminal, ShieldCheck, Landmark, Key, Mail, Cpu, RefreshCw 
} from 'lucide-react';
import { motion } from 'motion/react';

export default function Test() {
  const navigate = useNavigate();
  const { handleLogin } = useAuth();
  
  const [stats, setStats] = useState({
    users: 0,
    gigs: 0,
    orders: 0,
    messages: 0
  });
  const [loadingStats, setLoadingStats] = useState(true);
  const [creatingAccounts, setCreatingAccounts] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (msg: string) => {
    setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev.slice(0, 19)]);
  };

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await fetch('/api/test/quick-stats');
      const data = await res.json();
      setStats(data);
      addLog("System statistics updated successfully.");
    } catch (e) {
      addLog("Failed to fetch system stats.");
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchStats();
    addLog("Sandbox loaded. Ready for MVP partner testing.");
  }, []);

  const setupAndLogin = async (roleType: 'finder' | 'seller') => {
    setCreatingAccounts(true);
    addLog(`Setting up premium test profiles on database...`);
    try {
      const res = await fetch('/api/test/setup-accounts', { method: 'POST' });
      const data = await res.json();
      
      if (res.ok && data.success) {
        if (roleType === 'finder') {
          handleLogin(data.finder);
          addLog("Logged in as premium Buyer: Elena.");
          navigate('/marketplace');
        } else {
          handleLogin(data.seller);
          addLog("Logged in as premium Provider: Xavier Grey.");
          navigate('/dashboard');
        }
      } else {
        addLog("Error setting up partner test accounts.");
      }
    } catch (e) {
      addLog("Network error setting up accounts.");
    } finally {
      setCreatingAccounts(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-rose-500/30 pt-32 pb-24">
      {/* Immersive Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] bg-rose-900/5 blur-[150px] rounded-full opacity-40" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[70%] h-[70%] bg-indigo-900/5 blur-[150px] rounded-full opacity-40" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 space-y-16">
        
        {/* Header Block */}
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-rose-500/10 rounded-full border border-rose-500/20 text-rose-400 text-[10px] font-bold uppercase tracking-widest leading-none mb-2">
            <Cpu className="w-3.5 h-3.5" />
            Active MVP Partner Control & Sandbox
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-light text-white tracking-tighter">
            Instant Demo <span className="text-rose-500 font-normal font-serif">Playground</span>
          </h1>
          <p className="max-w-xl mx-auto text-zinc-500 text-sm font-light">
            Skip registration friction! Run standard scenario tests with built-in sandbox controls crafted for team evaluation.
          </p>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { label: 'Total Accounts', value: stats.users, icon: Users, color: 'text-indigo-400' },
            { label: 'Active Services', value: stats.gigs, icon: Sparkles, color: 'text-rose-400' },
            { label: 'Escrow Orders', value: stats.orders, icon: ShoppingBag, color: 'text-emerald-400' },
            { label: 'System Messages', value: stats.messages, icon: MessageSquare, color: 'text-amber-400' },
          ].map((item, index) => (
            <div key={index} className="relative bg-zinc-900/40 backdrop-blur-md border border-white/5 rounded-3xl p-6 flex flex-col justify-between h-40">
              <div className="flex justify-between items-start">
                <span className="text-[9px] uppercase tracking-[0.1em] text-zinc-500 font-bold">{item.label}</span>
                <item.icon className={`w-5 h-5 ${item.color}`} />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-display font-light">{loadingStats ? '...' : item.value}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Instant Access Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          
          {/* Option A: Buyer */}
          <div className="relative group bg-zinc-900/20 backdrop-blur-2xl border border-white/5 rounded-[40px] p-10 hover:border-white/10 transition-all">
            <div className="space-y-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Landmark className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-light tracking-tight">Elena (Buyer Persona)</h3>
                <p className="text-zinc-500 text-xs font-light leading-relaxed">
                  Diamond-tier VIP client with rich search capability. Test browsing premium listings, messaging providers, and placing Escrow Orders.
                </p>
              </div>
              <button
                onClick={() => setupAndLogin('finder')}
                disabled={creatingAccounts}
                className="w-full py-5 bg-white text-black hover:bg-zinc-200 transition-all rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] flex items-center justify-center gap-2 shadow-xl shadow-white/5"
              >
                Sign In & Enter Market
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Option B: Seller */}
          <div className="relative group bg-zinc-900/20 backdrop-blur-2xl border border-white/5 rounded-[40px] p-10 hover:border-white/10 transition-all">
            <div className="space-y-6">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-light tracking-tight">Xavier Grey (Service Provider)</h3>
                <p className="text-zinc-500 text-xs font-light leading-relaxed">
                  Elite verified provider with an hour rate of $250. Test creating custom gigs, managing milestones, responding to chat requests, and project delivery.
                </p>
              </div>
              <button
                onClick={() => setupAndLogin('seller')}
                disabled={creatingAccounts}
                className="w-full py-5 bg-rose-500 text-white hover:bg-rose-600 transition-all rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] flex items-center justify-center gap-2 shadow-xl shadow-rose-500/20"
              >
                Sign In & Enter Dashboard
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>

        {/* Feature Highlights / Manual Testing Scenarios */}
        <div className="bg-zinc-900/30 border border-white/5 rounded-[48px] p-10 md:p-14 space-y-10">
          <div className="space-y-2">
            <h3 className="text-3xl font-display font-light tracking-tight">Standard MVP Test Workflows</h3>
            <p className="text-zinc-500 text-xs font-light">Confirm our most advanced, state-of-the-art mechanisms are operating perfectly.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Key className="w-5 h-5 text-indigo-400" />
                <h4 className="text-sm font-semibold text-white">1. End-to-End Encryption (E2EE)</h4>
              </div>
              <p className="text-zinc-500 text-xs font-light leading-relaxed">
                Messages are secured with real-time RSA-OAEP asymmetric key exchange! Keys are generated natively on-device, registered to the server, and encrypted in the client so transcripts are unreadable on the back-end db.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-rose-400" />
                <h4 className="text-sm font-semibold text-white">2. Escrow & Hourly Delivery Logs</h4>
              </div>
              <p className="text-zinc-500 text-xs font-light leading-relaxed">
                When a service provider finishes their project, they submit a detailed delivery log (minimum 500 chars). The platform holds funds securely and releases them automatic after 14 days or instantly upon Buyer acceptance.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-emerald-400" />
                <h4 className="text-sm font-semibold text-white">3. Buyer Safety Policy Limits</h4>
              </div>
              <p className="text-zinc-500 text-xs font-light leading-relaxed">
                To guarantee client safety, Sellers cannot initiate contact with clients out of the blue. Contact is only unlocked when a Buyer initiating the message first or places an Escrow Order!
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <RefreshCw className="w-5 h-5 text-amber-400 animate-spin-slow" />
                <h4 className="text-sm font-semibold text-white">4. Perspective Preview Toggle</h4>
              </div>
              <p className="text-zinc-500 text-xs font-light leading-relaxed">
                Go to a provider profile while logged in. Team members can easily click "Preview Profile" on their own profile to see how it appears to buyers in real-time.
              </p>
            </div>
          </div>
        </div>

        {/* Realtime Terminal Console */}
        <div className="bg-black border border-white/10 rounded-[40px] p-8 md:p-10 space-y-6">
          <div className="flex justify-between items-center border-b border-white/5 pb-6">
            <div className="flex items-center gap-3">
              <Terminal className="w-5 h-5 text-gray-500" />
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-bold">Simulator Console Logs</span>
            </div>
            <button 
              onClick={fetchStats}
              className="flex items-center gap-2 p-2.5 bg-white/5 hover:bg-white/10 rounded-full transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
            </button>
          </div>

          <div className="font-mono text-[11px] text-zinc-400 space-y-2 max-h-48 overflow-y-auto">
            {logs.map((log, i) => (
              <div key={i} className="leading-relaxed whitespace-pre-wrap">
                {log}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
