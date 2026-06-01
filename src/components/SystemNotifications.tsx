import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Shield, Bell, CheckCircle, XCircle, Clock, Info } from 'lucide-react';

interface Notification {
  id: number;
  title: string;
  message: string;
  type: 'warning' | 'restriction' | 'info' | 'success';
  created_at: string;
}

export default function SystemNotifications({ userId }: { userId: number }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, [userId]);

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`/api/notifications/${userId}`);
      const data = await res.json();
      setNotifications(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-rose-500/20 border-t-rose-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-display font-light text-white tracking-tight">System Alerts</h2>
          <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-2">Security & Account Notifications</p>
        </div>
        <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
          <Bell className="w-6 h-6 text-zinc-500" />
        </div>
      </div>

      {notifications.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {notifications.map((notif) => (
            <motion.div 
              key={notif.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-6 rounded-[32px] border backdrop-blur-xl flex gap-6 transition-all hover:bg-white/[0.02] ${
                notif.type === 'restriction' ? 'bg-rose-500/5 border-rose-500/20' :
                notif.type === 'warning' ? 'bg-amber-500/5 border-amber-500/20' :
                notif.type === 'success' ? 'bg-emerald-500/5 border-emerald-500/20' :
                'bg-white/5 border-white/10'
              }`}
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                notif.type === 'restriction' ? 'bg-rose-500/20 text-rose-500' :
                notif.type === 'warning' ? 'bg-amber-500/20 text-amber-500' :
                notif.type === 'success' ? 'bg-emerald-500/20 text-emerald-500' :
                'bg-zinc-800 text-zinc-400'
              }`}>
                {notif.type === 'restriction' ? <Shield className="w-6 h-6" /> :
                 notif.type === 'warning' ? <AlertTriangle className="w-6 h-6" /> :
                 notif.type === 'success' ? <CheckCircle className="w-6 h-6" /> :
                 <Info className="w-6 h-6" />}
              </div>
              
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-white tracking-tight">{notif.title}</h3>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                    {new Date(notif.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-zinc-400 text-sm font-light leading-relaxed italic font-serif">
                  {notif.message}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-zinc-900/20 rounded-[48px] border border-dashed border-white/10">
          <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6 text-zinc-700">
            <Bell className="w-8 h-8" />
          </div>
          <p className="text-zinc-600 uppercase tracking-[0.3em] text-[10px] font-bold">No notifications yet</p>
        </div>
      )}
    </div>
  );
}
