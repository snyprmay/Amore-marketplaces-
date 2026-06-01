import React, { useState, useEffect } from 'react';
import { 
  DollarSign, ArrowUpRight, ArrowDownRight, 
  Clock, CheckCircle2, XCircle, Loader2, 
  CreditCard, Wallet, Landmark, Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Withdrawal {
  id: number;
  amount: number;
  method: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  created_at: string;
  processed_at: string | null;
}

export default function EarningsManager({ user, onUpdate }: { user: any, onUpdate?: () => void }) {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('stripe');
  const [details, setDetails] = useState({ email: '' });

  useEffect(() => {
    fetchWithdrawals();
  }, [user.id]);

  const fetchWithdrawals = async () => {
    try {
      const res = await fetch(`/api/withdrawals/${user.id}`);
      const data = await res.json();
      setWithdrawals(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parseFloat(amount) > user.earnings) {
      alert('Insufficient balance');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/withdrawals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          amount: parseFloat(amount),
          method,
          details
        })
      });
      if (res.ok) {
        setShowWithdrawModal(false);
        setAmount('');
        fetchWithdrawals();
        if (onUpdate) onUpdate();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
      case 'pending': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'rejected': return 'text-rose-500 bg-rose-500/10 border-rose-500/20';
      default: return 'text-zinc-500 bg-white/5 border-white/10';
    }
  };

  return (
    <div className="space-y-8 md:space-y-12">
      {/* Balance Card */}
      <div className="bg-white/5 rounded-[48px] p-10 md:p-16 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/5 blur-[120px] -z-10 group-hover:bg-rose-500/10 transition-all duration-1000"></div>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-rose-500/10 rounded-xl flex items-center justify-center border border-rose-500/20">
                <Wallet className="w-5 h-5 text-rose-500" />
              </div>
              <h3 className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Available Balance</h3>
            </div>
            <div className="text-6xl md:text-8xl font-display font-light tracking-tighter text-white">
              ${user.earnings?.toLocaleString() || '0.00'}
            </div>
            <p className="text-zinc-500 text-xs font-light italic font-serif">
              Funds are automatically released to your balance after milestone approval.
            </p>
          </div>

          <button 
            onClick={() => setShowWithdrawModal(true)}
            disabled={!user.earnings || user.earnings <= 0}
            className="px-12 py-6 bg-white text-black rounded-3xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-2xl shadow-white/5 flex items-center gap-4 disabled:opacity-50"
          >
            <ArrowUpRight className="w-5 h-5" /> Withdraw Funds
          </button>
        </div>
      </div>

      {/* History Table */}
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-display font-light italic text-white tracking-tight">Withdrawal <span className="text-rose-500">History</span></h3>
          <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">
            {withdrawals.length} Transactions
          </div>
        </div>

        <div className="bg-white/5 rounded-[40px] border border-white/10 overflow-hidden backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5">
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Date</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Amount</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Method</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Status</th>
                  <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold text-right">Processed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {withdrawals.length > 0 ? withdrawals.map((w) => (
                  <tr key={w.id} className="group hover:bg-white/[0.02] transition-all">
                    <td className="px-8 py-6">
                      <div className="text-xs text-white font-medium">{new Date(w.created_at).toLocaleDateString()}</div>
                      <div className="text-[10px] text-zinc-600 font-mono">{new Date(w.created_at).toLocaleTimeString()}</div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="text-lg font-display text-white tracking-tight">${w.amount.toLocaleString()}</div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        {w.method === 'stripe' ? <CreditCard className="w-3 h-3 text-indigo-400" /> : <Landmark className="w-3 h-3 text-blue-400" />}
                        <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">{w.method}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest border ${getStatusColor(w.status)}`}>
                        {w.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="text-[10px] text-zinc-500 italic font-serif">
                        {w.processed_at ? new Date(w.processed_at).toLocaleDateString() : '---'}
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="px-8 py-24 text-center">
                      <div className="space-y-4">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-800 border border-white/5">
                          <Clock className="w-8 h-8" />
                        </div>
                        <p className="text-zinc-500 text-sm font-light italic font-serif">No withdrawal history found.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Withdraw Modal */}
      <AnimatePresence>
        {showWithdrawModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWithdrawModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[48px] p-12 shadow-2xl"
            >
              <div className="text-center space-y-4 mb-10">
                <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center mx-auto border border-emerald-500/20 mb-6">
                  <DollarSign className="w-10 h-10 text-emerald-500" />
                </div>
                <h3 className="text-4xl font-display font-light text-white tracking-tighter italic">Request <span className="text-emerald-500">Payout</span></h3>
                <p className="text-zinc-500 text-sm font-light italic font-serif">
                  Available for withdrawal: <span className="text-white font-bold not-italic">${user.earnings?.toLocaleString()}</span>
                </p>
              </div>

              <form onSubmit={handleWithdraw} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Amount to Withdraw ($)</label>
                  <input 
                    required
                    type="number"
                    max={user.earnings}
                    min={10}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all text-white placeholder:text-zinc-700"
                    placeholder="e.g. 100"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Payout Method</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      type="button"
                      onClick={() => setMethod('stripe')}
                      className={`py-4 rounded-2xl border transition-all flex flex-col items-center gap-2 ${
                        method === 'stripe' ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-500' : 'bg-white/5 border-white/10 text-zinc-500 hover:text-white'
                      }`}
                    >
                      <CreditCard className="w-5 h-5" />
                      <span className="text-[8px] font-bold uppercase tracking-widest">Stripe</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => setMethod('paypal')}
                      className={`py-4 rounded-2xl border transition-all flex flex-col items-center gap-2 ${
                        method === 'paypal' ? 'bg-blue-500/10 border-blue-500/50 text-blue-500' : 'bg-white/5 border-white/10 text-zinc-500 hover:text-white'
                      }`}
                    >
                      <Send className="w-5 h-5" />
                      <span className="text-[8px] font-bold uppercase tracking-widest">PayPal</span>
                    </button>
                  </div>
                </div>

                {method === 'paypal' && (
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">PayPal Email</label>
                    <input 
                      required
                      type="email"
                      value={details.email}
                      onChange={(e) => setDetails({ email: e.target.value })}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="your@email.com"
                    />
                  </div>
                )}

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowWithdrawModal(false)}
                    className="flex-1 py-5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting || !amount || parseFloat(amount) <= 0}
                    className="flex-[2] py-5 bg-emerald-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Request Payout'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
