import React, { useState, useEffect } from 'react';
import { Shield, AlertCircle, MapPin, CheckCircle2, Clock, Loader2, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SafetyProtocolProps {
  order: any;
  user: any;
  onUpdate?: () => void;
}

export default function SafetyProtocol({ order, user, onUpdate }: SafetyProtocolProps) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSafeWordModal, setShowSafeWordModal] = useState(false);
  const [safeWord, setSafeWord] = useState(order.safe_word || '');
  const [isSettingSafeWord, setIsSettingSafeWord] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, [order.id]);

  const fetchLogs = async () => {
    try {
      const res = await fetch(`/api/safety/logs/${order.id}`);
      const data = await res.json();
      setLogs(data);
    } catch (e) {
      console.error(e);
    }
  };

  const logEvent = async (type: 'check_in' | 'check_out' | 'panic') => {
    setLoading(true);
    try {
      // Get GPS location
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      const res = await fetch('/api/safety/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          userId: user.id,
          type,
          lat: position.coords.latitude,
          lng: position.coords.longitude
        })
      });

      if (res.ok) {
        fetchLogs();
        if (onUpdate) onUpdate();
      }
    } catch (e) {
      console.error('Safety log error:', e);
      alert('Could not get GPS location. Please enable location services for safety features.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetSafeWord = async () => {
    setIsSettingSafeWord(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/safe-word`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ safeWord })
      });
      if (res.ok) {
        setShowSafeWordModal(false);
        if (onUpdate) onUpdate();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSettingSafeWord(false);
    }
  };

  const hasCheckedIn = logs.some(l => l.type === 'check_in' && l.user_id === user.id);
  const hasCheckedOut = logs.some(l => l.type === 'check_out' && l.user_id === user.id);
  const isPanicActive = logs.some(l => l.type === 'panic');

  return (
    <div className="mt-8 p-6 md:p-8 bg-zinc-900/50 rounded-[32px] border border-white/5 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/20">
            <Shield className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white tracking-tight">Safe-Meeting Protocol</h4>
            <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Real-time Safety Net Active</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowSafeWordModal(true)}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-bold uppercase tracking-widest text-zinc-400 border border-white/5 transition-all flex items-center gap-2"
          >
            <Lock className="w-3 h-3" /> {order.safe_word ? 'Update Safe-word' : 'Set Safe-word'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {!hasCheckedIn ? (
          <button 
            onClick={() => logEvent('check_in')}
            disabled={loading}
            className="flex items-center justify-center gap-3 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
            Start Service (Check-in)
          </button>
        ) : !hasCheckedOut ? (
          <button 
            onClick={() => logEvent('check_out')}
            disabled={loading}
            className="flex items-center justify-center gap-3 py-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all border border-white/10 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            End Service (Check-out)
          </button>
        ) : (
          <div className="flex items-center justify-center gap-3 py-4 bg-emerald-500/10 text-emerald-500 rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] border border-emerald-500/20">
            <CheckCircle2 className="w-4 h-4" /> Service Completed
          </div>
        )}

        <button 
          onClick={() => {
            if (window.confirm('Trigger panic alert? This will notify the other party and our safety team immediately.')) {
              logEvent('panic');
            }
          }}
          disabled={loading || isPanicActive}
          className={`flex items-center justify-center gap-3 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all border ${
            isPanicActive 
              ? 'bg-rose-500 text-white border-rose-600 animate-pulse' 
              : 'bg-rose-500/10 text-rose-500 border-rose-500/20 hover:bg-rose-500/20'
          } disabled:opacity-50`}
        >
          <AlertCircle className="w-4 h-4" />
          {isPanicActive ? 'Panic Alert Active' : 'Panic Button'}
        </button>

        <div className="flex items-center gap-4 px-6 py-4 bg-black/20 rounded-2xl border border-white/5">
          <Clock className="w-4 h-4 text-zinc-500" />
          <div className="flex-1">
            <div className="text-[8px] uppercase tracking-widest text-zinc-500 font-bold">Last Update</div>
            <div className="text-[10px] text-white font-medium">
              {logs[0] ? new Date(logs[0].created_at).toLocaleTimeString() : 'No logs yet'}
            </div>
          </div>
        </div>
      </div>

      {logs.length > 0 && (
        <div className="pt-4 border-t border-white/5">
          <h5 className="text-[8px] uppercase tracking-[0.3em] text-zinc-600 font-bold mb-4">Safety Timeline</h5>
          <div className="space-y-3">
            {logs.slice(0, 3).map((log, i) => (
              <div key={log.id} className="flex items-center justify-between text-[10px]">
                <div className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full ${
                    log.type === 'panic' ? 'bg-rose-500' : 
                    log.type === 'check_in' ? 'bg-emerald-500' : 'bg-indigo-500'
                  }`} />
                  <span className="text-zinc-400 capitalize">{log.type.replace('_', ' ')}</span>
                  <span className="text-zinc-600">by {log.user_id === user.id ? 'You' : 'Other Party'}</span>
                </div>
                <span className="text-zinc-600 font-mono">{new Date(log.created_at).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <AnimatePresence>
        {showSafeWordModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSafeWordModal(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 rounded-[40px] p-8 md:p-12 shadow-2xl border border-white/10"
            >
              <div className="space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-16 h-16 bg-rose-500/10 rounded-2xl flex items-center justify-center mx-auto border border-rose-500/20 mb-4">
                    <Lock className="w-8 h-8 text-rose-500" />
                  </div>
                  <h3 className="text-2xl font-display italic">Digital <span className="text-rose-500">Safe-word</span></h3>
                  <p className="text-zinc-500 text-xs font-light italic font-serif">
                    Choose a word that, when typed in chat, will immediately trigger a discreet safety alert.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Your Safe-word</label>
                  <input 
                    type="text"
                    value={safeWord}
                    onChange={(e) => setSafeWord(e.target.value)}
                    placeholder="e.g. Pineapple"
                    className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                  />
                </div>

                <button 
                  onClick={handleSetSafeWord}
                  disabled={!safeWord || isSettingSafeWord}
                  className="w-full py-5 bg-rose-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-rose-600 transition-all shadow-xl shadow-rose-500/20 disabled:opacity-50"
                >
                  {isSettingSafeWord ? 'Saving...' : 'Set Safe-word'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
