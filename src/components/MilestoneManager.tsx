import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertCircle, Send, ShieldCheck, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useSocket } from '../contexts/SocketContext';

interface Milestone {
  id: number;
  order_id: number;
  title: string;
  description: string;
  amount: number;
  status: 'pending' | 'escrowed' | 'submitted' | 'approved' | 'disputed';
  created_at: string;
}

interface MilestoneManagerProps {
  orderId: number;
  role: 'finder' | 'seller';
  onStatusChange?: () => void;
}

export default function MilestoneManager({ orderId, role, onStatusChange }: MilestoneManagerProps) {
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<number | null>(null);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [pendingMilestoneId, setPendingMilestoneId] = useState<number | null>(null);
  const [selectedMilestone, setSelectedMilestone] = useState<Milestone | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const { lastStatusUpdate } = useSocket();

  useEffect(() => {
    if (lastStatusUpdate && lastStatusUpdate.orderId === orderId) {
      fetchMilestones();
    }
  }, [lastStatusUpdate, orderId]);

  useEffect(() => {
    fetchMilestones();
  }, [orderId]);

  const fetchMilestones = async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}/milestones`);
      const data = await res.json();
      setMilestones(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitWork = async (milestoneId: number) => {
    setSubmitting(milestoneId);
    try {
      const res = await fetch(`/api/milestones/${milestoneId}/submit`, { method: 'POST' });
      if (res.ok) {
        fetchMilestones();
        onStatusChange?.();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(null);
    }
  };

  const handleApproveMilestone = async (milestoneId: number) => {
    setSubmitting(milestoneId);
    try {
      const res = await fetch(`/api/milestones/${milestoneId}/approve`, { method: 'POST' });
      if (res.ok) {
        fetchMilestones();
        onStatusChange?.();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(null);
    }
  };

  const handleApproveClick = (milestoneId: number) => {
    setPendingMilestoneId(milestoneId);
    setShowSafetyModal(true);
  };

  const handleSafetyResponse = async (disloyalAttempt: boolean) => {
    if (!pendingMilestoneId) return;
    
    if (disloyalAttempt) {
      try {
        // Fetch order to get seller_id
        const orderRes = await fetch(`/api/orders/${orderId}`);
        const order = await orderRes.json();
        
        await fetch(`/api/users/${order.seller_id}/flag`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: "Finder reported off-platform payment attempt during release." })
        });
        alert("Thank you for reporting. We have flagged the provider for investigation.");
      } catch (e) {
        console.error("Flagging error:", e);
      }
    }

    await handleApproveMilestone(pendingMilestoneId);
    setShowSafetyModal(false);
    setPendingMilestoneId(null);
  };

  const handleCreateDispute = async () => {
    if (!disputeReason) return;
    try {
      const res = await fetch('/api/disputes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          milestoneId: selectedMilestone?.id,
          initiatorId: JSON.parse(localStorage.getItem('user') || '{}').id,
          reason: disputeReason
        })
      });
      if (res.ok) {
        setShowDisputeModal(false);
        setDisputeReason('');
        fetchMilestones();
        onStatusChange?.();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="py-8 text-center text-zinc-500 italic font-serif">Loading milestones...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-display font-light text-white flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-500" />
          Escrow Milestones
        </h3>
        <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">
          {milestones.length} Total Milestones
        </div>
      </div>

      <div className="space-y-4">
        {milestones.map((milestone, index) => (
          <div key={milestone.id} className="bg-white/5 rounded-[32px] border border-white/10 p-6 md:p-8 hover:bg-white/[0.07] transition-all group">
            <div className="flex flex-col md:flex-row justify-between gap-6">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-[10px] font-bold text-white border border-white/10">
                    {index + 1}
                  </span>
                  <h4 className="text-lg font-display text-white">{milestone.title}</h4>
                  <span className={`px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-[0.2em] border ${
                    milestone.status === 'approved' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                    milestone.status === 'submitted' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' :
                    milestone.status === 'disputed' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' :
                    'bg-white/5 text-zinc-500 border-white/10'
                  }`}>
                    {milestone.status}
                  </span>
                </div>
                <p className="text-zinc-500 text-sm font-light leading-relaxed italic font-serif">{milestone.description}</p>
              </div>

              <div className="flex flex-col items-end justify-between gap-4 min-w-[150px]">
                <div className="text-right">
                  <div className="text-2xl font-display text-white tracking-tighter">${milestone.amount}</div>
                  <div className="text-[8px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Milestone Value</div>
                </div>

                <div className="flex gap-2 w-full md:w-auto">
                  {role === 'seller' && milestone.status === 'pending' && (
                    <button 
                      onClick={() => handleSubmitWork(milestone.id)}
                      disabled={submitting === milestone.id}
                      className="flex-1 md:flex-none px-6 py-3 bg-white text-black rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-zinc-200 transition-all flex items-center justify-center gap-2"
                    >
                      <Send className="w-3 h-3" /> {submitting === milestone.id ? 'Submitting...' : 'Submit Work'}
                    </button>
                  )}

                  {role === 'finder' && milestone.status === 'submitted' && (
                    <button 
                      onClick={() => handleApproveClick(milestone.id)}
                      disabled={submitting === milestone.id}
                      className="flex-1 md:flex-none px-6 py-3 bg-emerald-500 text-white rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-emerald-600 transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-3 h-3" /> {submitting === milestone.id ? 'Approving...' : 'Approve & Release'}
                    </button>
                  )}

                  {milestone.status !== 'approved' && milestone.status !== 'disputed' && (
                    <button 
                      onClick={() => {
                        setSelectedMilestone(milestone);
                        setShowDisputeModal(true);
                      }}
                      className="p-3 bg-white/5 hover:bg-rose-500/10 text-zinc-500 hover:text-rose-500 rounded-xl transition-all border border-white/10"
                      title="Open Dispute"
                    >
                      <AlertCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {showSafetyModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSafetyModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[48px] p-12 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 blur-[100px] -z-10"></div>
              
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-rose-500 text-white rounded-2xl">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-3xl font-display font-light text-white tracking-tight">Safety Verification</h3>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold">Escrow Protection</p>
                </div>
              </div>

              <p className="text-white text-lg font-display mb-8 leading-relaxed">
                Before we release the funds, did the service provider attempt to take payment or move communication outside of Amore Marketplace?
              </p>

              <div className="space-y-4">
                <button 
                  onClick={() => handleSafetyResponse(true)}
                  className="w-full py-5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-rose-500/20 transition-all"
                >
                  Yes, they attempted circumvention
                </button>
                <button 
                  onClick={() => handleSafetyResponse(false)}
                  className="w-full py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                >
                  No, everything was on-platform
                </button>
                <button 
                  onClick={() => setShowSafetyModal(false)}
                  className="w-full py-4 text-zinc-500 text-[10px] font-bold uppercase tracking-[0.3em] hover:text-white transition-all"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showDisputeModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDisputeModal(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[48px] p-12 shadow-2xl"
            >
              <h3 className="text-3xl font-display font-light text-white mb-6">Open Dispute</h3>
              <p className="text-zinc-500 text-sm font-light italic font-serif mb-8">
                Please provide a detailed reason for opening a dispute. Our mediation team will review the case within 24-48 hours.
              </p>
              
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Reason for Dispute</label>
                  <textarea 
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    rows={4}
                    className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none text-white placeholder:text-zinc-700"
                    placeholder="Describe the issue in detail..."
                  />
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={() => setShowDisputeModal(false)}
                    className="flex-1 py-5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleCreateDispute}
                    disabled={!disputeReason}
                    className="flex-[2] py-5 bg-rose-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-rose-600 transition-all shadow-xl shadow-rose-500/20 disabled:opacity-50"
                  >
                    Submit Dispute
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
