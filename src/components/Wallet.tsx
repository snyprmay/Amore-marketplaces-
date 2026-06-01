import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wallet as WalletIcon, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Clock, 
  Download, 
  Filter, 
  Search,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  History,
  CreditCard,
  Banknote
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';

interface Transaction {
  type: 'order' | 'tip' | 'withdrawal';
  id: number;
  amount: number;
  status: string;
  created_at: string;
  counterparty_id: number | null;
  counterparty_name: string | null;
}

interface Balance {
  available: number;
  pending: number;
}

interface WalletProps {
  userId: number;
}

export const Wallet: React.FC<WalletProps> = ({ userId }) => {
  const [balance, setBalance] = useState<Balance>({ available: 0, pending: 0 });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'order' | 'tip' | 'withdrawal'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState('paypal');
  const [withdrawDetails, setWithdrawDetails] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  useEffect(() => {
    fetchWalletData();
  }, [userId]);

  const fetchWalletData = async () => {
    setLoading(true);
    try {
      const [balanceRes, transRes] = await Promise.all([
        fetch(`/api/wallet/balance/${userId}`),
        fetch(`/api/wallet/transactions/${userId}`)
      ]);
      const balanceData = await balanceRes.json();
      const transData = await transRes.json();
      setBalance(balanceData);
      setTransactions(transData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0 || amount > balance.available) {
      alert("Invalid amount");
      return;
    }

    setWithdrawing(true);
    try {
      const res = await fetch('/api/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          amount,
          method: withdrawMethod,
          details: { account: withdrawDetails }
        })
      });
      if (res.ok) {
        setShowWithdrawModal(false);
        setWithdrawAmount('');
        setWithdrawDetails('');
        fetchWalletData();
        alert("Withdrawal request submitted successfully!");
      } else {
        const data = await res.json();
        alert(data.error || "Withdrawal failed");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setWithdrawing(false);
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(20, 20, 20);
    doc.text('Amore Wallet - Transaction History', 14, 22);
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated on: ${format(new Date(), 'PPP p')}`, 14, 30);
    doc.text(`User ID: ${userId}`, 14, 36);
    
    // Balance Summary
    doc.setFontSize(14);
    doc.setTextColor(20, 20, 20);
    doc.text('Balance Summary', 14, 50);
    doc.setFontSize(11);
    doc.text(`Available Balance: $${balance.available.toFixed(2)}`, 14, 58);
    doc.text(`Pending Balance: $${balance.pending.toFixed(2)}`, 14, 64);

    // Table
    const tableData = filteredTransactions.map(t => [
      format(new Date(t.created_at), 'MMM d, yyyy HH:mm'),
      t.type.toUpperCase(),
      t.counterparty_name || 'N/A',
      t.status.toUpperCase(),
      `$${t.amount.toFixed(2)}`
    ]);

    (doc as any).autoTable({
      startY: 75,
      head: [['Date', 'Type', 'Counterparty/Method', 'Status', 'Amount']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [225, 29, 72] }, // rose-600
    });

    doc.save(`amore_wallet_history_${userId}.pdf`);
  };

  const filteredTransactions = transactions.filter(t => {
    const matchesFilter = filter === 'all' || t.type === filter;
    const matchesSearch = !searchTerm || 
      (t.counterparty_name?.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (t.type.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (t.status.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <WalletIcon className="w-12 h-12 text-rose-500/20" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="col-span-1 md:col-span-2 bg-gradient-to-br from-rose-600 to-rose-900 rounded-[32px] p-8 text-white relative overflow-hidden shadow-2xl"
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 backdrop-blur-xl rounded-xl flex items-center justify-center">
                  <WalletIcon className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium opacity-60 uppercase tracking-widest">Available Balance</span>
              </div>
              <CreditCard className="w-8 h-8 opacity-20" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-6xl font-display font-light tracking-tighter">${balance.available.toFixed(2)}</span>
              <span className="text-xl opacity-60">USD</span>
            </div>
            <div className="mt-12 flex gap-4">
              <button 
                onClick={() => setShowWithdrawModal(true)}
                className="px-8 py-3 bg-white text-rose-900 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-rose-50 transition-colors"
              >
                Withdraw Funds
              </button>
              <button 
                onClick={exportToPDF}
                className="px-8 py-3 bg-white/10 backdrop-blur-xl text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-white/20 transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Export History
              </button>
            </div>
          </div>
          {/* Decorative elements */}
          <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute -left-20 -top-20 w-80 h-80 bg-rose-400/10 rounded-full blur-3xl"></div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-zinc-900/40 backdrop-blur-3xl rounded-[32px] p-8 border border-white/5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
              <span className="text-sm font-medium text-zinc-500 uppercase tracking-widest">Pending Escrow</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-display font-light tracking-tighter text-white">${balance.pending.toFixed(2)}</span>
              <span className="text-sm text-zinc-500">USD</span>
            </div>
          </div>
          <div className="mt-8 p-4 bg-amber-500/5 rounded-2xl border border-amber-500/10">
            <p className="text-[10px] text-amber-500/60 leading-relaxed uppercase tracking-wider">
              Funds are held in escrow until order completion.
            </p>
          </div>
        </motion.div>
      </div>

      {/* Transactions Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <h3 className="text-2xl font-display text-white">Transaction History</h3>
          <div className="h-px w-24 bg-gradient-to-r from-white/20 to-transparent"></div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input 
              type="text"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-zinc-900/40 border border-white/5 rounded-2xl pl-12 pr-6 py-3 text-sm text-white focus:outline-none focus:border-rose-500/50 w-64"
            />
          </div>
          <div className="flex bg-zinc-900/40 border border-white/5 rounded-2xl p-1">
            {['all', 'order', 'tip', 'withdrawal'].map((t) => (
              <button
                key={t}
                onClick={() => setFilter(t as any)}
                className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${
                  filter === t ? 'bg-white text-black' : 'text-zinc-500 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-zinc-900/40 backdrop-blur-3xl rounded-[32px] border border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5">
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Transaction</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Date</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Status</th>
                <th className="px-8 py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              <AnimatePresence mode="popLayout">
                {filteredTransactions.map((tx) => (
                  <motion.tr 
                    key={`${tx.type}-${tx.id}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="group hover:bg-white/5 transition-colors"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          tx.type === 'withdrawal' ? 'bg-rose-500/10' : 'bg-emerald-500/10'
                        }`}>
                          {tx.type === 'withdrawal' ? (
                            <ArrowUpRight className="w-5 h-5 text-rose-500" />
                          ) : (
                            <ArrowDownLeft className="w-5 h-5 text-emerald-500" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-white capitalize">{tx.type}</p>
                          <p className="text-xs text-zinc-500">{tx.counterparty_name || 'System'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-sm text-zinc-400">{format(new Date(tx.created_at), 'MMM d, yyyy')}</p>
                      <p className="text-[10px] text-zinc-600 font-mono">{format(new Date(tx.created_at), 'HH:mm')}</p>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        {tx.status === 'completed' || tx.status === 'approved' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : tx.status === 'pending' || tx.status === 'escrowed' ? (
                          <Clock className="w-4 h-4 text-amber-500" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-500" />
                        )}
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${
                          tx.status === 'completed' || tx.status === 'approved' ? 'text-emerald-500' :
                          tx.status === 'pending' || tx.status === 'escrowed' ? 'text-amber-500' : 'text-rose-500'
                        }`}>
                          {tx.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <span className={`text-lg font-display tracking-tighter ${
                        tx.type === 'withdrawal' ? 'text-rose-500' : 'text-emerald-500'
                      }`}>
                        {tx.type === 'withdrawal' ? '-' : '+'}${tx.amount.toFixed(2)}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-8 py-24 text-center">
                    <History className="w-12 h-12 text-zinc-800 mx-auto mb-4" />
                    <p className="text-zinc-500 italic">No transactions found matching your criteria.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Withdrawal Modal */}
      <AnimatePresence>
        {showWithdrawModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWithdrawModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            ></motion.div>
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[40px] p-10 shadow-2xl overflow-hidden"
            >
              <div className="relative z-10 space-y-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-3xl font-display text-white">Withdraw Funds</h3>
                  <button onClick={() => setShowWithdrawModal(false)} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                    <History className="w-6 h-6 text-zinc-500 rotate-45" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-3 block">Amount to Withdraw</label>
                    <div className="relative">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-rose-500" />
                      <input 
                        type="number"
                        placeholder="0.00"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 rounded-2xl pl-14 pr-6 py-5 text-2xl text-white font-display focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <p className="mt-2 text-[10px] text-zinc-500">Available: ${balance.available.toFixed(2)}</p>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-3 block">Withdrawal Method</label>
                    <div className="grid grid-cols-2 gap-4">
                      <button 
                        onClick={() => setWithdrawMethod('paypal')}
                        className={`p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                          withdrawMethod === 'paypal' ? 'bg-white border-white text-black' : 'bg-white/5 border-white/5 text-zinc-500 hover:border-white/20'
                        }`}
                      >
                        <Banknote className="w-5 h-5" />
                        <span className="text-xs font-bold uppercase tracking-widest">PayPal</span>
                      </button>
                      <button 
                        onClick={() => setWithdrawMethod('payoneer')}
                        className={`p-4 rounded-2xl border transition-all flex items-center gap-3 ${
                          withdrawMethod === 'payoneer' ? 'bg-white border-white text-black' : 'bg-white/5 border-white/5 text-zinc-500 hover:border-white/20'
                        }`}
                      >
                        <CreditCard className="w-5 h-5" />
                        <span className="text-xs font-bold uppercase tracking-widest">Payoneer</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-3 block">Account Details</label>
                    <input 
                      type="text"
                      placeholder={withdrawMethod === 'paypal' ? "PayPal Email Address" : "Payoneer ID / Email"}
                      value={withdrawDetails}
                      onChange={(e) => setWithdrawDetails(e.target.value)}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>

                <button 
                  onClick={handleWithdraw}
                  disabled={withdrawing || !withdrawAmount || !withdrawDetails}
                  className="w-full py-5 bg-rose-600 text-white rounded-2xl font-bold uppercase tracking-[0.2em] text-xs hover:bg-rose-500 transition-all shadow-xl shadow-rose-600/20 disabled:opacity-50"
                >
                  {withdrawing ? 'Processing...' : 'Confirm Withdrawal'}
                </button>
              </div>
              
              {/* Decorative Background */}
              <div className="absolute -right-20 -bottom-20 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl"></div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
