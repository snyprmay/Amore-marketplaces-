import React, { useState } from 'react';
import { Crown, Check, Zap, Shield, Sparkles, CreditCard, ArrowRight, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useNotification } from '../contexts/NotificationContext';

interface MembershipProps {
  user: any;
  onUpdate: () => void;
}

export default function Membership({ user, onUpdate }: MembershipProps) {
  const [loading, setLoading] = useState(false);
  const { showNotification } = useNotification();

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      // In a real app, this would go to Stripe
      // For this demo, we'll simulate success for the Black Card
      const res = await fetch('/api/subscriptions/simulate-success', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, tier: 'black_card' })
      });
      
      if (res.ok) {
        onUpdate();
        showNotification('Welcome to the Elite. Your Black Card is now active.', 'success');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const isBlackCard = user?.subscription_tier === 'black_card';

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 md:py-24">
      <div className="text-center space-y-4 mb-16">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 bg-rose-500/10 text-rose-500 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] border border-rose-500/20"
        >
          <Crown className="w-3 h-3" /> Membership Tiers
        </motion.div>
        <h1 className="text-4xl md:text-6xl font-display italic tracking-tight">
          Elevate Your <span className="text-rose-500">Experience</span>
        </h1>
        <p className="text-zinc-500 text-lg max-w-2xl mx-auto font-serif italic">
          Choose the tier that matches your lifestyle. From casual linkups to elite companionship.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Standard Tier */}
        <div className="bg-zinc-900/50 rounded-[40px] p-8 md:p-12 border border-white/5 flex flex-col">
          <div className="mb-8">
            <h3 className="text-2xl font-bold text-white mb-2">Standard</h3>
            <p className="text-zinc-500 text-sm">The essential Amore experience.</p>
          </div>
          
          <div className="text-4xl font-display mb-8">$0 <span className="text-sm text-zinc-500 font-sans">/ month</span></div>

          <div className="space-y-4 mb-12 flex-1">
            <Feature item="Access to all standard listings" />
            <Feature item="Secure escrow payments" />
            <Feature item="Verified safety protocols" />
            <Feature item="Standard support" />
          </div>

          <button 
            disabled={!isBlackCard}
            className={`w-full py-5 rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all border ${
              !isBlackCard 
                ? 'bg-white/5 text-zinc-400 border-white/10 cursor-default' 
                : 'bg-zinc-800 text-white border-white/10 hover:bg-zinc-700'
            }`}
          >
            {!isBlackCard ? 'Current Plan' : 'Downgrade'}
          </button>
        </div>

        {/* Black Card Tier */}
        <div className="relative bg-zinc-900 rounded-[40px] p-8 md:p-12 border-2 border-rose-500 shadow-2xl shadow-rose-500/10 flex flex-col overflow-hidden">
          <div className="absolute top-0 right-0 p-8">
            <Sparkles className="w-8 h-8 text-rose-500 animate-pulse" />
          </div>

          <div className="mb-8">
            <div className="flex items-center gap-2 text-rose-500 text-[10px] font-bold uppercase tracking-widest mb-2">
              <Star className="w-3 h-3 fill-current" /> Most Exclusive
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Black Card</h3>
            <p className="text-zinc-500 text-sm">For those who demand the absolute best.</p>
          </div>
          
          <div className="text-4xl font-display mb-8">$99 <span className="text-sm text-zinc-500 font-sans">/ month</span></div>

          <div className="space-y-4 mb-12 flex-1">
            <Feature item="Zero Finder Fees on all bookings" highlight />
            <Feature item="Priority Access to 'Celebrity' tier providers" highlight />
            <Feature item="Dedicated AI Concierge match-hunting" highlight />
            <Feature item="Discreet 'Black Card' profile badge" />
            <Feature item="Unlimited Video Consultations" />
            <Feature item="24/7 Priority VIP Support" />
          </div>

          <button 
            onClick={handleSubscribe}
            disabled={loading || isBlackCard}
            className={`w-full py-5 rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all shadow-xl ${
              isBlackCard 
                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 cursor-default' 
                : 'bg-rose-500 text-white hover:bg-rose-600 shadow-rose-500/20'
            }`}
          >
            {loading ? 'Processing...' : isBlackCard ? 'Active Membership' : 'Upgrade to Black Card'}
          </button>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="mt-24 pt-24 border-t border-white/5">
        <h2 className="text-2xl font-display italic text-center mb-12">Tier <span className="text-rose-500">Comparison</span></h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/5">
                <th className="py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Feature</th>
                <th className="py-6 text-[10px] uppercase tracking-widest text-zinc-500 font-bold text-center">Standard</th>
                <th className="py-6 text-[10px] uppercase tracking-widest text-rose-500 font-bold text-center">Black Card</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              <Row label="Finder Fee" standard="5%" vip="0%" />
              <Row label="AI Concierge" standard="Basic" vip="Proactive Hunting" />
              <Row label="Provider Access" standard="Standard & Pro" vip="All (incl. Celebrity)" />
              <Row label="Video Calls" standard="Limited" vip="Unlimited" />
              <Row label="Support" standard="Email" vip="24/7 VIP Priority" />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Feature({ item, highlight }: { item: string; highlight?: boolean }) {
  return (
    <div className="flex items-start gap-3">
      <div className={`mt-1 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${highlight ? 'bg-rose-500 text-white' : 'bg-white/10 text-zinc-500'}`}>
        <Check className="w-2.5 h-2.5" />
      </div>
      <span className={`text-sm ${highlight ? 'text-white font-medium' : 'text-zinc-400'}`}>{item}</span>
    </div>
  );
}

function Row({ label, standard, vip }: { label: string; standard: string; vip: string }) {
  return (
    <tr className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
      <td className="py-6 text-zinc-300 font-medium">{label}</td>
      <td className="py-6 text-zinc-500 text-center">{standard}</td>
      <td className="py-6 text-white font-bold text-center">{vip}</td>
    </tr>
  );
}
