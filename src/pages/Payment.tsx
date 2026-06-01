import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CreditCard, ShieldCheck, Lock, ArrowLeft, CheckCircle2, AlertCircle, Plus, Trash2, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';

const stripePromise = loadStripe((import.meta as any).env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

interface MilestoneInput {
  title: string;
  description: string;
  amount: number;
}

const CheckoutForm = ({ amount, orderDetails, user, milestones, onSuccess }: { 
  amount: number, 
  orderDetails: any, 
  user: any, 
  milestones: MilestoneInput[],
  onSuccess: () => void 
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    setError(null);

    try {
      // 1. Create Payment Intent on server
      const piRes = await fetch('/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, orderId: orderDetails.id || 'temp' })
      });
      const { clientSecret } = await piRes.json();

      // 2. Confirm Payment
      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: {
          card: elements.getElement(CardElement) as any,
          billing_details: {
            name: user.name,
            email: user.email,
          },
        },
      });

      if (result.error) {
        setError(result.error.message || 'Payment failed');
      } else {
        if (result.paymentIntent.status === 'succeeded') {
          // 3. Create Order and Milestones
          const res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              finderId: user.id,
              sellerId: orderDetails.sellerId,
              gigId: orderDetails.gigId || null,
              offerId: orderDetails.offerId || null,
              amount: amount,
              requirements: orderDetails.requirements || {},
              status: 'escrowed',
              milestones: milestones
            })
          });

          if (res.ok) {
            onSuccess();
          } else {
            throw new Error('Failed to create order');
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during payment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100">
        <CardElement options={{
          style: {
            base: {
              fontSize: '16px',
              color: '#18181b',
              '::placeholder': { color: '#a1a1aa' },
            },
            invalid: { color: '#f43f5e' },
          },
        }} />
      </div>
      
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-rose-600 text-xs font-bold uppercase tracking-wider">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      <button 
        type="submit"
        disabled={!stripe || loading}
        className="w-full py-5 bg-rose-500 text-white rounded-2xl font-bold uppercase tracking-[0.3em] text-[10px] hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-rose-500/20 disabled:opacity-50 flex items-center justify-center gap-3"
      >
        {loading ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Processing...
          </>
        ) : `Securely Pay $${amount.toFixed(2)}`}
      </button>
    </form>
  );
};

const Payment = ({ user }: { user: any }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const orderDetails = location.state || {};
  
  const [success, setSuccess] = useState(false);
  const [milestones, setMilestones] = useState<MilestoneInput[]>([
    { title: 'Project Kickoff', description: 'Initial setup and planning', amount: (orderDetails.amount || 0) * 0.3 },
    { title: 'Final Delivery', description: 'Complete project handover', amount: (orderDetails.amount || 0) * 0.7 }
  ]);

  const amount = orderDetails.amount || orderDetails.price || 0;
  const serviceFee = amount * 0.05;
  const total = amount + serviceFee;

  const handleAddMilestone = () => {
    setMilestones([...milestones, { title: '', description: '', amount: 0 }]);
  };

  const handleRemoveMilestone = (index: number) => {
    setMilestones(milestones.filter((_, i) => i !== index));
  };

  const handleMilestoneChange = (index: number, field: keyof MilestoneInput, value: any) => {
    const newMilestones = [...milestones];
    newMilestones[index] = { ...newMilestones[index], [field]: value };
    setMilestones(newMilestones);
  };

  const isMilestonesValid = milestones.reduce((acc, m) => acc + Number(m.amount), 0) === amount && milestones.every(m => m.title && m.amount > 0);

  if (!orderDetails.sellerId) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-32 text-center space-y-6">
        <AlertCircle className="w-16 h-16 text-zinc-200 mx-auto" />
        <h2 className="text-2xl font-light tracking-tighter">No order details found</h2>
        <button onClick={() => navigate('/marketplace')} className="px-8 py-3 bg-zinc-900 text-white rounded-full text-xs font-bold uppercase tracking-widest">
          Back to Marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 pt-24 pb-12">
      <div className="max-w-6xl mx-auto px-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-zinc-400 hover:text-zinc-900 transition-all mb-8 group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span className="text-xs font-bold uppercase tracking-widest">Back</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Column: Milestones & Payment */}
          <div className="lg:col-span-8 space-y-8">
            {/* Milestone Configuration */}
            <div className="bg-white rounded-[40px] border border-zinc-100 shadow-sm p-8 md:p-12">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h2 className="text-3xl font-light tracking-tighter">Project Milestones</h2>
                  <p className="text-zinc-500 text-sm font-light italic font-serif">Define how the budget will be released</p>
                </div>
                <button 
                  onClick={handleAddMilestone}
                  className="p-3 bg-zinc-900 text-white rounded-2xl hover:bg-zinc-800 transition-all"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {milestones.map((milestone, index) => (
                  <div key={index} className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100 group">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      <div className="md:col-span-7 space-y-4">
                        <input 
                          type="text"
                          placeholder="Milestone Title"
                          value={milestone.title}
                          onChange={(e) => handleMilestoneChange(index, 'title', e.target.value)}
                          className="w-full bg-transparent border-b border-zinc-200 py-2 focus:outline-none focus:border-zinc-900 text-sm font-bold"
                        />
                        <textarea 
                          placeholder="Description of deliverables..."
                          value={milestone.description}
                          onChange={(e) => handleMilestoneChange(index, 'description', e.target.value)}
                          rows={2}
                          className="w-full bg-transparent border-b border-zinc-200 py-2 focus:outline-none focus:border-zinc-900 text-xs font-light italic font-serif resize-none"
                        />
                      </div>
                      <div className="md:col-span-3 flex flex-col justify-center">
                        <div className="relative">
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 text-zinc-400 font-bold">$</span>
                          <input 
                            type="number"
                            placeholder="0.00"
                            value={milestone.amount}
                            onChange={(e) => handleMilestoneChange(index, 'amount', e.target.value)}
                            className="w-full bg-transparent border-b border-zinc-200 py-2 pl-4 focus:outline-none focus:border-zinc-900 text-xl font-display"
                          />
                        </div>
                      </div>
                      <div className="md:col-span-2 flex items-center justify-end">
                        <button 
                          onClick={() => handleRemoveMilestone(index)}
                          className="p-3 text-zinc-300 hover:text-rose-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-8 p-6 bg-zinc-900 rounded-3xl flex justify-between items-center">
                <div className="flex items-center gap-3 text-white/60">
                  <Info className="w-4 h-4" />
                  <span className="text-[10px] uppercase tracking-widest font-bold">Total Allocated</span>
                </div>
                <div className={`text-2xl font-display ${milestones.reduce((acc, m) => acc + Number(m.amount), 0) === amount ? 'text-emerald-400' : 'text-rose-400'}`}>
                  ${milestones.reduce((acc, m) => acc + Number(m.amount), 0).toFixed(2)} / ${amount.toFixed(2)}
                </div>
              </div>
            </div>

            {/* Payment Section */}
            <div className={`bg-white rounded-[40px] border border-zinc-100 shadow-sm p-8 md:p-12 transition-all ${!isMilestonesValid ? 'opacity-50 pointer-events-none grayscale' : ''}`}>
              <h2 className="text-3xl font-light tracking-tighter mb-8">Payment Information</h2>
              <Elements stripe={stripePromise}>
                <CheckoutForm 
                  amount={total} 
                  orderDetails={orderDetails} 
                  user={user} 
                  milestones={milestones}
                  onSuccess={() => setSuccess(true)}
                />
              </Elements>
            </div>
          </div>

          {/* Right Column: Summary */}
          <div className="lg:col-span-4 space-y-8">
            <div className="bg-white rounded-[40px] border border-zinc-100 shadow-sm p-8 sticky top-32">
              <h3 className="text-xl font-light tracking-tighter mb-8">Order Summary</h3>
              
              <div className="space-y-4 mb-8">
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500 font-light">Service Price</span>
                  <span className="font-bold">${amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-zinc-500 font-light">Platform Fee (5%)</span>
                  <span className="font-bold">${serviceFee.toFixed(2)}</span>
                </div>
                <div className="pt-6 border-t border-zinc-100 flex justify-between items-center">
                  <span className="text-lg font-light tracking-tighter">Total</span>
                  <span className="text-3xl font-bold text-rose-500 tracking-tighter">${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="p-6 bg-emerald-50 rounded-3xl border border-emerald-100 space-y-4">
                <div className="flex items-center gap-3 text-emerald-600">
                  <ShieldCheck className="w-5 h-5" />
                  <span className="text-[10px] uppercase tracking-[0.2em] font-bold">Amore Escrow Protection</span>
                </div>
                <p className="text-xs text-emerald-700 font-light leading-relaxed italic font-serif">
                  Your payment is held securely. Funds are only released to the provider as milestones are approved by you.
                </p>
              </div>

              <div className="mt-8 flex items-center justify-center gap-2 text-zinc-400">
                <Lock className="w-3 h-3" />
                <span className="text-[10px] uppercase tracking-widest font-bold">Secure Stripe Payment</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {success && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-[200] bg-white flex items-center justify-center text-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="space-y-8 max-w-md">
              <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-500">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <div className="space-y-4">
                <h2 className="text-4xl font-light tracking-tighter">Payment Successful</h2>
                <p className="text-zinc-500 font-light">Your order has been secured in escrow. Redirecting to your dashboard...</p>
              </div>
              <div className="w-full h-1 bg-zinc-100 rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 3 }} onAnimationComplete={() => navigate('/dashboard')} className="h-full bg-emerald-500" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Payment;
