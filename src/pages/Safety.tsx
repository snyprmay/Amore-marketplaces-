import React from 'react';
import { Shield, AlertCircle, PhoneCall, Crown, Lock, Eye, Zap } from 'lucide-react';
import { motion } from 'motion/react';

const Safety = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12 md:py-24">
      <div className="text-center space-y-4 mb-16">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 bg-rose-500/10 text-rose-500 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] border border-rose-500/20"
        >
          <Shield className="w-3 h-3" /> Safety & Trust
        </motion.div>
        <h1 className="text-4xl md:text-6xl font-display italic tracking-tight text-white">
          Your Security is <span className="text-rose-500">Paramount</span>
        </h1>
        <p className="text-zinc-500 text-lg max-w-2xl mx-auto font-serif italic">
          Amore is built with multiple layers of protection to ensure every "ship" is secure, discreet, and professional.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        <SafetyCard 
          icon={<Lock className="w-6 h-6" />}
          title="Discreet Identity"
          description="Your personal details are never shared. We use end-to-end encryption for all communications and secure escrow for all transactions."
          color="rose"
        />
        <SafetyCard 
          icon={<Shield className="w-6 h-6" />}
          title="Safe-Meeting Protocol"
          description="For in-person linkups, use our real-time safety net. Check-in when you arrive and check-out when you leave to log your GPS location securely."
          color="rose"
        />
        <SafetyCard 
          icon={<AlertCircle className="w-6 h-6" />}
          title="Panic & Safe-words"
          description="Trigger a discreet panic alert via the 'Panic' button or by typing your pre-agreed digital safe-word in chat. Our team is notified instantly."
          color="rose"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-zinc-900/50 rounded-[40px] p-8 md:p-12 border border-white/5">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-rose-500/10 rounded-2xl flex items-center justify-center text-rose-500">
              <Eye className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-white">Verification Tiers</h3>
          </div>
          <div className="space-y-6">
            <VerificationStep 
              title="Standard Verification"
              description="Basic identity check via government ID and phone verification."
            />
            <VerificationStep 
              title="Elite Verification"
              description="Enhanced background checks and video verification for 'Celebrity' tier members."
            />
            <VerificationStep 
              title="Financial Verification"
              description="Proof of funds for high-value bookings to ensure serious intent."
            />
          </div>
        </div>

        <div className="bg-zinc-900 rounded-[40px] p-8 md:p-12 border border-rose-500/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8">
            <PhoneCall className="w-12 h-12 text-rose-500/20" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold text-white">24/7 VIP Support</h3>
            </div>
            <p className="text-zinc-400 text-sm mb-8 leading-relaxed">
              Our dedicated safety team is available around the clock. If you ever feel unsafe or encounter an issue, we are one tap away.
            </p>
            <button className="w-full py-5 bg-rose-500 hover:bg-rose-600 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all shadow-xl shadow-rose-500/20">
              Contact Safety Team
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function SafetyCard({ icon, title, description, color }: { icon: React.ReactNode; title: string; description: string; color: string }) {
  return (
    <div className="bg-zinc-900/50 p-8 rounded-[40px] border border-white/5 hover:border-rose-500/30 transition-colors group">
      <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center text-zinc-400 mb-6 group-hover:text-rose-500 transition-colors">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white mb-3">{title}</h3>
      <p className="text-sm text-zinc-500 leading-relaxed">
        {description}
      </p>
    </div>
  );
}

function VerificationStep({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex gap-4">
      <div className="mt-1 w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
      <div>
        <h4 className="text-white font-bold text-sm mb-1">{title}</h4>
        <p className="text-zinc-500 text-xs leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

export default Safety;
