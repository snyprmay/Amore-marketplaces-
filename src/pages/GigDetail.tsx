import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Star, Clock, ShieldCheck, MessageSquare, ArrowRight, User, CheckCircle2, ChevronRight, Share2, Heart, Info, Video } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SellerRankBadge } from '../components/SellerRankBadge';

import { trackView } from '../utils/recentViews';

interface GigDetailProps {
  user: any;
}

export default function GigDetail({ user }: GigDetailProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [gig, setGig] = useState<any>(null);
  const [media, setMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMedia, setActiveMedia] = useState(0);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderLoading, setOrderLoading] = useState(false);
  const [requirements, setRequirements] = useState<{[key: string]: string}>({});

  useEffect(() => {
    fetchGig();
  }, [id]);

  const fetchGig = async () => {
    try {
      const res = await fetch(`/api/gigs`);
      const data = await res.json();
      const found = data.find((g: any) => g.id === parseInt(id!));
      setGig(found);
      
      if (found) {
        // Track view locally
        trackView({
          id: found.id,
          type: 'gig',
          title: found.title,
          price: found.price,
          seller_name: found.seller_name,
          category: found.category
        });

        // Log view to backend for analytics
        fetch(`/api/gigs/${found.id}/view`, { method: 'POST' }).catch(console.error);

        const mediaRes = await fetch(`/api/user-media/${found.seller_id}`);
        const mediaData = await mediaRes.json();
        setMedia(mediaData);
        
        // Initialize requirements
        if (found.requirements) {
          const initialReqs: {[key: string]: string} = {};
          found.requirements.forEach((req: string) => {
            initialReqs[req] = '';
          });
          setRequirements(initialReqs);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOrder = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    setOrderLoading(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          finderId: user.id,
          sellerId: gig.seller_id,
          gigId: gig.id,
          amount: gig.price,
          requirements: requirements
        })
      });
      if (res.ok) {
        setShowOrderModal(false);
        navigate('/dashboard');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setOrderLoading(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-white font-display italic text-2xl animate-pulse">Loading...</div>;
  if (!gig) return <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-white font-display italic text-2xl">Gig not found</div>;

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans pt-24 md:pt-32 pb-20 overflow-x-hidden">
      <div className="max-w-7xl mx-auto py-8 md:py-12 px-4 md:px-6 relative z-10">
        {/* Atmospheric Glows */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-rose-900/10 blur-[120px] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-900/10 blur-[120px] rounded-full" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 md:gap-16">
          {/* Left Column: Gig Details */}
          <div className="lg:col-span-2 space-y-12 md:space-y-16">
            <div className="space-y-6 md:space-y-8">
              <div className="flex items-center gap-3 text-zinc-500 text-[10px] md:text-xs uppercase tracking-[0.3em] font-bold">
                <span className="hover:text-rose-500 cursor-pointer transition-colors">{gig.category}</span>
                <ChevronRight className="w-3 h-3 md:w-4 md:h-4" />
                <span className="text-rose-500">Service Details</span>
              </div>
              <h1 className="text-4xl md:text-7xl font-display font-light tracking-tighter leading-[0.9] italic">
                {gig.title}
              </h1>
              
              <div className="flex flex-wrap items-center gap-6 md:gap-10 py-6 border-y border-white/5">
                <div className="flex items-center gap-4">
                  <div 
                    onClick={() => navigate(`/profile/${gig.seller_id}`)}
                    className="w-12 h-12 md:w-16 md:h-16 bg-white/5 rounded-[24px] overflow-hidden border border-white/10 shadow-xl group cursor-pointer"
                  >
                    {gig.seller_avatar ? (
                      <img src={gig.seller_avatar} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                    ) : (
                      <User className="w-6 h-6 md:w-8 md:h-8 m-3 md:m-4 text-zinc-600" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-3">
                      <div 
                        onClick={() => navigate(`/profile/${gig.seller_id}`)}
                        className="font-display text-lg md:text-xl italic cursor-pointer hover:text-rose-500 transition-colors"
                      >
                        {gig.seller_name}
                      </div>
                      {gig.rank && <SellerRankBadge rank={gig.rank} />}
                    </div>
                    <div className="flex items-center gap-1.5 text-amber-400 text-xs md:text-sm">
                      <Star className="w-4 h-4 fill-amber-400" />
                      <span className="font-bold text-zinc-300">4.9</span>
                      <span className="text-zinc-600">(128 reviews)</span>
                    </div>
                  </div>
                </div>
                <div className="hidden md:block h-12 w-[1px] bg-white/10" />
                <div className="flex items-center gap-3 text-zinc-500 text-xs md:text-sm uppercase tracking-widest font-bold">
                  <Clock className="w-5 h-5 text-rose-500" />
                  <span>24h Delivery</span>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="aspect-video bg-white/5 rounded-[60px] overflow-hidden shadow-2xl border border-white/10 relative group">
                {media.length > 0 ? (
                  media[activeMedia].type === 'video' ? (
                    <video 
                      src={media[activeMedia].url} 
                      controls 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img 
                      src={media[activeMedia].url} 
                      alt="" 
                      className={`w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 ${media[activeMedia].is_blurred ? 'blur-2xl' : ''}`}
                      referrerPolicy="no-referrer"
                    />
                  )
                ) : (
                  <img 
                    src={`https://picsum.photos/seed/${gig.id}/1920/1080`} 
                    alt="" 
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                )}
                <div className="absolute top-6 right-6 md:top-10 md:right-10 flex gap-4 opacity-100 md:opacity-0 group-hover:opacity-100 transition-all">
                  <button className="w-12 h-12 md:w-16 md:h-16 bg-zinc-950/80 backdrop-blur-xl rounded-[24px] flex items-center justify-center text-white hover:bg-zinc-900 transition-all shadow-2xl border border-white/10">
                    <Share2 className="w-5 h-5 md:w-6 md:h-6" />
                  </button>
                  <button className="w-12 h-12 md:w-16 md:h-16 bg-zinc-950/80 backdrop-blur-xl rounded-[24px] flex items-center justify-center text-rose-500 hover:bg-zinc-900 transition-all shadow-2xl border border-white/10">
                    <Heart className="w-5 h-5 md:w-6 md:h-6" />
                  </button>
                </div>
              </div>

              {media.length > 1 && (
                <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                  {media.map((m, i) => (
                    <button
                      key={m.id}
                      onClick={() => setActiveMedia(i)}
                      className={`relative w-24 h-24 md:w-32 md:h-32 rounded-3xl overflow-hidden border-2 transition-all shrink-0 ${activeMedia === i ? 'border-rose-500 scale-105 shadow-xl shadow-rose-500/20' : 'border-white/10 hover:border-white/30'}`}
                    >
                      {m.type === 'video' ? (
                        <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                          <Video className="w-6 h-6 text-zinc-500" />
                        </div>
                      ) : (
                        <img src={m.url} alt="" className={`w-full h-full object-cover ${m.is_blurred ? 'blur-md' : ''}`} referrerPolicy="no-referrer" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-8 md:space-y-10">
              <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter italic">About this <span className="text-rose-500">Service</span></h2>
              <div className="bg-white/5 rounded-[60px] border border-white/10 shadow-2xl p-8 md:p-16 backdrop-blur-sm">
                <p className="text-zinc-400 leading-relaxed font-light text-lg md:text-2xl font-serif italic whitespace-pre-wrap">
                  {gig.description}
                </p>
              </div>
            </div>

            <div className="space-y-8 md:space-y-10">
              <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter italic">What's <span className="text-rose-500">Included</span></h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {[
                  "1-on-1 Consultation",
                  "Customized Experience",
                  "24/7 Support",
                  "Satisfaction Guarantee",
                  "Secure Escrow Payment",
                  "Confidentiality Agreement"
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-5 p-6 md:p-8 bg-white/5 rounded-[32px] border border-white/10 shadow-xl backdrop-blur-sm group hover:border-rose-500/30 transition-all">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <span className="font-light text-zinc-300 text-base md:text-lg">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Pricing & Actions */}
          <div className="lg:col-span-1">
            <div className="sticky top-32 space-y-8">
              <div className="bg-zinc-900 rounded-[60px] border border-white/10 shadow-2xl overflow-hidden backdrop-blur-xl">
                <div className="p-10 md:p-14 space-y-10 md:space-y-12">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <h3 className="text-2xl md:text-3xl font-display font-light italic">Premium Package</h3>
                      <p className="text-zinc-600 text-[10px] md:text-xs font-bold uppercase tracking-[0.3em]">Full Experience</p>
                    </div>
                    <div className="text-4xl md:text-5xl font-display text-rose-500">${gig.price}</div>
                  </div>

                  <div className="space-y-5 md:space-y-6">
                    <div className="flex items-center gap-4 text-zinc-400 font-light text-base md:text-lg">
                      <div className="w-10 h-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                        <Clock className="w-5 h-5" />
                      </div>
                      <span>24-hour delivery</span>
                    </div>
                    <div className="flex items-center gap-4 text-zinc-400 font-light text-base md:text-lg">
                      <div className="w-10 h-10 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <span>Secure Escrow Protection</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <button 
                      onClick={() => setShowOrderModal(true)}
                      className="w-full py-6 md:py-8 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-xs md:text-sm hover:bg-rose-600 transition-all flex items-center justify-center gap-3 group shadow-2xl shadow-rose-500/30"
                    >
                      Continue to Order
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-all" />
                    </button>
                    <button 
                      onClick={() => navigate(`/chat/${gig.seller_id}`)}
                      className="w-full py-6 md:py-8 bg-white/5 border border-white/10 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-xs md:text-sm hover:bg-white/10 transition-all flex items-center justify-center gap-3 backdrop-blur-xl"
                    >
                      <MessageSquare className="w-5 h-5" />
                      Contact Seller
                    </button>
                  </div>

                  <div className="pt-8 border-t border-white/5 flex items-center justify-center gap-3 text-zinc-600 text-[10px] uppercase tracking-[0.3em] font-bold">
                    <ShieldCheck className="w-5 h-5 text-rose-500/50" />
                    <span>Money Back Guarantee</span>
                  </div>
                </div>
              </div>

              <div className="bg-rose-500/5 rounded-[48px] p-8 md:p-10 space-y-4 md:space-y-6 border border-rose-500/10 backdrop-blur-sm">
                <div className="flex items-center gap-4 text-rose-500">
                  <Info className="w-5 h-5 md:w-6 md:h-6" />
                  <span className="font-bold text-[10px] md:text-xs uppercase tracking-[0.3em]">Safety First</span>
                </div>
                <p className="text-zinc-500 text-sm md:text-base font-light leading-relaxed italic font-serif">
                  Always communicate through Amore to protect your payments and personal information.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Order Confirmation Modal */}
      <AnimatePresence>
        {showOrderModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOrderModal(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-xl bg-zinc-900 rounded-[60px] shadow-2xl overflow-hidden border border-white/10"
            >
              <div className="p-10 md:p-16 space-y-10 md:space-y-12">
                <div className="text-center space-y-4">
                  <h2 className="text-4xl md:text-5xl font-display font-light italic tracking-tight">Confirm Your <span className="text-rose-500">Order</span></h2>
                  <p className="text-zinc-500 font-light text-base md:text-lg italic font-serif">Review your service details before proceeding.</p>
                </div>

                <div className="bg-white/5 rounded-[40px] p-8 md:p-10 space-y-5 md:space-y-6 border border-white/5">
                  <div className="flex justify-between items-center text-base md:text-lg">
                    <span className="text-zinc-500">Service Price</span>
                    <span className="font-bold">${gig.price}</span>
                  </div>
                  <div className="flex justify-between items-center text-base md:text-lg">
                    <span className="text-zinc-500">Service Fee (10%)</span>
                    <span className="font-bold">${(gig.price * 0.1).toFixed(2)}</span>
                  </div>
                  <div className="pt-6 md:pt-8 border-t border-white/10 flex justify-between items-center">
                    <span className="text-zinc-300 font-bold text-base md:text-lg">Total Amount</span>
                    <span className="text-3xl md:text-4xl font-display text-rose-500">${(gig.price * 1.1).toFixed(2)}</span>
                  </div>
                </div>

                {gig.requirements && gig.requirements.length > 0 && (
                  <div className="space-y-6">
                    <h3 className="text-xl font-display italic">Requirements</h3>
                    <div className="space-y-4">
                      {gig.requirements.map((req: string, i: number) => (
                        <div key={i} className="space-y-2">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">{req}</label>
                          <textarea
                            required
                            value={requirements[req] || ''}
                            onChange={(e) => setRequirements(prev => ({ ...prev, [req]: e.target.value }))}
                            className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white placeholder:text-zinc-700 resize-none"
                            placeholder="Your answer..."
                            rows={2}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-6">
                  <div className="flex gap-4 p-6 bg-emerald-500/5 rounded-[32px] border border-emerald-500/10">
                    <ShieldCheck className="w-6 h-6 text-emerald-500 shrink-0" />
                    <p className="text-xs md:text-sm text-emerald-500/80 leading-relaxed italic font-serif">
                      Your payment will be held in secure escrow and only released to the seller once you approve the completed service.
                    </p>
                  </div>

                  <button 
                    onClick={handleOrder}
                    disabled={orderLoading}
                    className="w-full py-6 md:py-8 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-xs md:text-sm hover:bg-rose-600 transition-all shadow-2xl shadow-rose-500/30 disabled:opacity-50"
                  >
                    {orderLoading ? 'Processing...' : 'Confirm & Pay'}
                  </button>
                  <button 
                    onClick={() => setShowOrderModal(false)}
                    className="w-full py-4 md:py-6 text-zinc-600 font-bold uppercase tracking-[0.3em] text-[10px] md:text-xs hover:text-zinc-400 transition-all"
                  >
                    Cancel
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
