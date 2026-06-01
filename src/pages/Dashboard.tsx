import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, Settings, Briefcase, Heart, MessageSquare, 
  Plus, DollarSign, Clock, CheckCircle, XCircle, Star,
  ArrowRight, Shield, Video, MapPin, Link as LinkIcon,
  Trash2, Edit3, ExternalLink, LayoutDashboard, Sparkles, AlertCircle,
  ShieldCheck, CreditCard, ShoppingBag, BarChart3, Award, Gem, Loader2, Bell, Calendar, Wallet as WalletIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../App';
import { aiService } from '../services/aiService';
import MilestoneManager from '../components/MilestoneManager';
import { ReviewModal } from '../components/ReviewModal';
import SafetyProtocol from '../components/SafetyProtocol';

import { BookingCalendar } from '../components/BookingCalendar';
import { Wallet } from '../components/Wallet';

import SellerAnalytics from '../components/SellerAnalytics';
import SystemNotifications from '../components/SystemNotifications';
import EarningsManager from '../components/EarningsManager';

interface DashboardProps {
  user: any;
}

const getRankLabel = (level: number) => {
  switch(level) {
    case 0: return 'New User';
    case 1: return 'Advanced User';
    case 2: return 'Elite User';
    case 3: return 'Master User';
    default: return 'New User';
  }
};

export default function Dashboard({ user }: DashboardProps) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stripeOnboardingLoading, setStripeOnboardingLoading] = useState(false);
  const [stripeStatus, setStripeStatus] = useState<{ complete: boolean } | null>(null);
  const { lastStatusUpdate } = useSocket();

  useEffect(() => {
    if (lastStatusUpdate) {
      // Refresh data if an order status changed
      if (user?.role === 'finder') {
        // We need to trigger fetchData in FinderDashboard
      } else {
        // We need to trigger fetchOrders in SellerDashboard
      }
    }
  }, [lastStatusUpdate]);

  useEffect(() => {
    if (user?.role === 'seller') {
      checkStripeStatus();
    }
  }, [user]);

  const checkStripeStatus = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/stripe/account-status/${user.id}`);
      const data = await res.json();
      setStripeStatus(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleStripeConnect = async () => {
    if (!user) return;
    setStripeOnboardingLoading(true);
    try {
      const res = await fetch('/api/stripe/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStripeOnboardingLoading(false);
    }
  };

  if (user.role === 'finder') {
    return <FinderDashboard user={user} activeTab={activeTab} setActiveTab={setActiveTab} />;
  }
  return (
    <SellerDashboard 
      user={user} 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      stripeStatus={stripeStatus}
      handleStripeConnect={handleStripeConnect}
      stripeOnboardingLoading={stripeOnboardingLoading}
    />
  );
}

function FinderDashboard({ user, activeTab, setActiveTab }: any) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [showPostModal, setShowPostModal] = useState(false);
  const [showProposalsModal, setShowProposalsModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [proposals, setProposals] = useState<any[]>([]);
  const [proposalsLoading, setProposalsLoading] = useState(false);
  const [postLoading, setPostLoading] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedOrderForReview, setSelectedOrderForReview] = useState<any>(null);
  const [newRequest, setNewRequest] = useState({
    title: '',
    description: '',
    budget: '',
    category: 'Events',
    budgetType: 'fixed'
  });
  const [aiRecommendations, setAiRecommendations] = useState<any[]>([]);
  const [recommending, setRecommending] = useState(false);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState(user.kyc_status || 'unverified');
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [dailyMatches, setDailyMatches] = useState<any[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [currentVibe, setCurrentVibe] = useState(user.current_vibe || 'Chill');
  const [updatingVibe, setUpdatingVibe] = useState(false);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [favoritesLoading, setFavoritesLoading] = useState(false);

  const vibes = ['Romantic', 'Professional', 'Adventurous', 'Chill', 'Excited', 'Mysterious'];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const getConciergeMessage = () => {
    switch (currentVibe) {
      case 'Romantic': return "Love is in the air tonight. I've curated some special matches for you.";
      case 'Professional': return "Networking is key. Here are some high-value connections.";
      case 'Adventurous': return "Ready for a thrill? These profiles are looking for excitement.";
      case 'Chill': return "Relax and browse. The community is calm and welcoming.";
      case 'Excited': return "Energy is high! Connect with someone who matches your spark.";
      case 'Mysterious': return "Intrigue awaits. Discover the hidden gems of Amore.";
      default: return "The community is active tonight. Your concierge is ready.";
    }
  };

  useEffect(() => {
    fetchData();
    fetchDailyMatches();
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    setFavoritesLoading(true);
    try {
      const res = await fetch(`/api/favorites/${user.id}`);
      const data = await res.json();
      setFavorites(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setFavoritesLoading(false);
    }
  };

  const fetchDailyMatches = async () => {
    setLoadingMatches(true);
    try {
      const res = await fetch(`/api/users/${user.id}/daily-matches`);
      const data = await res.json();
      setDailyMatches(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setDailyMatches([]);
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleUpdateVibe = async (vibe: string) => {
    setUpdatingVibe(true);
    try {
      const res = await fetch(`/api/users/${user.id}/vibe`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vibe })
      });
      if (res.ok) {
        setCurrentVibe(vibe);
        refreshUser();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingVibe(false);
    }
  };

  const fetchData = async () => {
    try {
      const reqRes = await fetch(`/api/requests?finderId=${user.id}`);
      const reqData = await reqRes.json();
      setRequests(Array.isArray(reqData) ? reqData : []);
      
      const orderRes = await fetch(`/api/orders?finderId=${user.id}`);
      const orderData = await orderRes.json();
      setOrders(Array.isArray(orderData) ? orderData : []);
    } catch (e) {
      console.error(e);
      setRequests([]);
      setOrders([]);
    }
  };

  const fetchProposals = async (requestId: number) => {
    setProposalsLoading(true);
    try {
      const res = await fetch(`/api/proposals?requestId=${requestId}`);
      const data = await res.json();
      setProposals(data);
    } catch (e) {
      console.error(e);
    } finally {
      setProposalsLoading(false);
    }
  };

  const handleReviewSubmit = async (reviewData: any) => {
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...reviewData,
          order_id: selectedOrderForReview?.id,
          reviewer_id: user.id,
          reviewee_id: selectedOrderForReview?.seller_id
        })
      });

      if (response.ok) {
        setShowReviewModal(false);
        fetchData();
      }
    } catch (error) {
      console.error('Error submitting review:', error);
    }
  };

  const handleViewProposals = async (req: any) => {
    setSelectedRequest(req);
    setShowProposalsModal(true);
    fetchProposals(req.id);
    
    // Fetch AI Recommendations
    setRecommending(true);
    try {
      const gigsRes = await fetch('/api/gigs');
      const allGigs = await gigsRes.json();
      const recommendations = await aiService.getRecommendations(req, allGigs);
      
      // Map recommendation IDs back to gig objects
      const recommendedGigs = recommendations.map((rec: any) => {
        const gig = allGigs.find((g: any) => g.id === rec.gigId);
        return gig ? { ...gig, aiReason: rec.reason } : null;
      }).filter(Boolean);
      
      setAiRecommendations(recommendedGigs);
    } catch (e) {
      console.error(e);
    } finally {
      setRecommending(false);
    }
  };

  const handleAcceptProposal = (proposal: any) => {
    navigate('/payment', {
      state: {
        proposalId: proposal.id,
        requestId: selectedRequest.id,
        sellerId: proposal.seller_id,
        amount: proposal.bid_amount,
        title: `Proposal for: ${selectedRequest.title}`,
        delivery: 'TBD'
      }
    });
  };

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setModerationError(null);
    setPostLoading(true);
    
    try {
      // AI Moderation
      const moderation = await aiService.moderateContent(`${newRequest.title} ${newRequest.description}`);
      if (!moderation.isSafe) {
        setModerationError(moderation.reason);
        setPostLoading(false);
        return;
      }

      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          finderId: user.id,
          ...newRequest,
          budget: parseFloat(newRequest.budget)
        })
      });
      if (res.ok) {
        setShowPostModal(false);
        fetchData();
        setNewRequest({ title: '', description: '', budget: '', category: 'Events', budgetType: 'fixed' });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPostLoading(false);
    }
  };

  const handleVerifyPayment = async () => {
    setVerifyingPayment(true);
    try {
      const res = await fetch(`/api/users/${user.id}/verify-payment`, {
        method: 'PUT'
      });
      if (res.ok) {
        alert('Payment system verified successfully');
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setVerifyingPayment(false);
    }
  };

  const checkVerificationStatus = async () => {
    try {
      const res = await fetch(`/api/stripe/verification-status/${user.id}`);
      const data = await res.json();
      setVerificationStatus(data.status);
    } catch (e) {
      console.error(e);
    }
  };

  const handleStartVerification = async () => {
    setVerificationLoading(true);
    try {
      const res = await fetch('/api/stripe/create-verification-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      const data = await res.json();
      if (data.url) {
        window.open(data.url, '_blank');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleAcceptDelivery = async (orderId: number) => {
    if (!confirm("Are you sure you want to accept this delivery? This will release the funds to the seller.")) return;
    try {
      const res = await fetch(`/api/orders/${orderId}/accept`, { method: 'POST' });
      if (res.ok) {
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [selectedOrderForDispute, setSelectedOrderForDispute] = useState<any>(null);

  const handleDisputeOrder = async () => {
    if (!disputeReason) return;
    try {
      const res = await fetch(`/api/orders/${selectedOrderForDispute.id}/dispute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: disputeReason })
      });
      if (res.ok) {
        setShowDisputeModal(false);
        setDisputeReason('');
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-rose-500/30 pt-24 md:pt-32 pb-20">
      {/* Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] bg-rose-900/5 blur-[150px] rounded-full opacity-50" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[70%] h-[70%] bg-indigo-900/5 blur-[150px] rounded-full opacity-50" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-16">
          {/* Sidebar */}
          <div className="w-full lg:w-80 space-y-8">
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-b from-white/10 to-transparent rounded-[40px] blur-sm opacity-50 group-hover:opacity-100 transition duration-1000"></div>
              <div className="relative p-8 bg-zinc-900/40 backdrop-blur-3xl rounded-[40px] border border-white/10 text-center shadow-2xl">
                <div className="relative inline-block mb-6">
                  <div className="w-20 h-20 md:w-24 md:h-24 bg-zinc-900 rounded-[32px] p-1 border border-white/10 shadow-2xl mx-auto overflow-hidden">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-zinc-500">
                        <User className="w-10 h-10" />
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-emerald-500 rounded-2xl border-4 border-zinc-900 flex items-center justify-center shadow-lg">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                </div>
                <h3 className="font-display text-2xl font-light tracking-tight text-white">{user.name || 'User'}</h3>
                <div className="flex flex-col items-center gap-1 mt-2">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-[0.3em] font-bold">Finder Profile</p>
                  <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10">
                    <span className="text-[8px] text-emerald-500 uppercase tracking-widest font-bold">
                      {getRankLabel(user.rank_level || 0)}
                    </span>
                  </div>
                </div>
                
                {user.subscription_tier === 'black_card' && (
                  <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-rose-500/10 text-rose-500 rounded-full text-[8px] font-bold uppercase tracking-widest border border-rose-500/20">
                    <Gem className="w-3 h-3" /> Black Card Member
                  </div>
                )}
                
                <div className="mt-8 pt-8 border-t border-white/5 grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-xl font-display text-white">{requests.length}</div>
                    <div className="text-[8px] text-zinc-500 uppercase tracking-widest font-bold">Requests</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl font-display text-white">{orders.length}</div>
                    <div className="text-[8px] text-zinc-500 uppercase tracking-widest font-bold">Orders</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex lg:flex-col overflow-x-auto no-scrollbar gap-3 pb-2 lg:pb-0">
              {[
                { id: 'overview', label: 'Overview', icon: LayoutDashboard },
                { id: 'requests', label: 'My Requests', icon: Heart },
                { id: 'favorites', label: 'Favorites', icon: Star },
                { id: 'orders', label: 'Active Orders', icon: Briefcase },
                { id: 'verification', label: 'Verification', icon: ShieldCheck },
                { id: 'notifications', label: 'Alerts', icon: Bell },
              ].map((tab) => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-shrink-0 lg:w-full flex items-center gap-4 px-8 py-5 rounded-[24px] transition-all font-bold text-[10px] uppercase tracking-[0.2em] border ${
                    activeTab === tab.id 
                    ? 'bg-white text-black border-white shadow-xl shadow-white/5' 
                    : 'text-zinc-500 hover:text-white hover:bg-white/5 border-transparent'
                  }`}
                >
                  <tab.icon className="w-5 h-5" /> {tab.label}
                </button>
              ))}
              <button 
                onClick={() => navigate('/chat/list')}
                className="flex-shrink-0 lg:w-full flex items-center gap-4 px-8 py-5 rounded-[24px] transition-all font-bold text-[10px] uppercase tracking-[0.2em] text-zinc-500 hover:text-white hover:bg-white/5 border border-transparent"
              >
                <MessageSquare className="w-5 h-5" /> Messages
              </button>
            </div>

            <button 
              onClick={() => navigate('/profile/' + user.id)}
              className="w-full py-5 bg-white/5 border border-white/10 text-white rounded-[24px] font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-white/10 transition-all flex items-center justify-center gap-3"
            >
              <User className="w-4 h-4" /> View Public Profile
            </button>
          </div>

          <div className="flex-1 space-y-12">
            {activeTab === 'overview' && (
              <div className="space-y-12">
                {/* Concierge Header */}
                <div className="space-y-4">
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col md:flex-row md:items-end justify-between gap-6"
                  >
                    <div className="space-y-2">
                      <h1 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">
                        {getGreeting()}, <span className="text-rose-500">{(user.name || 'User').split(' ')[0]}</span>.
                      </h1>
                      <p className="text-zinc-500 text-lg font-light italic font-serif">
                        {getConciergeMessage()}
                      </p>
                    </div>

                    {/* Vibe Selector */}
                    <div className="bg-white/5 p-4 rounded-[32px] border border-white/10 flex items-center gap-4">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold ml-4">Current Vibe:</span>
                      <div className="flex gap-2">
                        {vibes.map(v => (
                          <button
                            key={v}
                            onClick={() => handleUpdateVibe(v)}
                            disabled={updatingVibe}
                            className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border ${
                              currentVibe === v 
                                ? 'bg-rose-500 text-white border-rose-500 shadow-lg shadow-rose-500/20' 
                                : 'bg-white/5 text-zinc-500 border-white/10 hover:border-white/20'
                            }`}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Daily Matches - "For You" */}
                <section className="space-y-8">
                  <div className="flex items-center gap-6">
                    <h2 className="text-2xl font-display font-light tracking-tight text-white">For You</h2>
                    <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
                    <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Daily Matches</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {loadingMatches ? (
                      [1, 2, 3].map(i => (
                        <div key={i} className="h-64 bg-white/5 rounded-[48px] animate-pulse border border-white/10" />
                      ))
                    ) : dailyMatches.map(match => (
                      <motion.div 
                        key={match.id}
                        whileHover={{ y: -5 }}
                        className="bg-zinc-900/40 backdrop-blur-3xl p-8 rounded-[48px] border border-white/10 shadow-2xl relative overflow-hidden group cursor-pointer"
                        onClick={() => navigate(`/profile/${match.id}`)}
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                          <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-white/10 shadow-2xl group-hover:border-rose-500/50 transition-colors">
                            <img 
                              src={match.avatar_url || `https://picsum.photos/seed/${match.id}/200`} 
                              alt={match.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="space-y-2">
                            <h3 className="text-xl font-display font-light text-white">{match.name}</h3>
                            <div className="flex items-center justify-center gap-2">
                              <span className="px-3 py-1 bg-white/5 rounded-full border border-white/10 text-[8px] text-zinc-400 uppercase tracking-widest">
                                {match.current_vibe || 'Chill'}
                              </span>
                              {match.verification_tier === 'verified' && (
                                <ShieldCheck className="w-3 h-3 text-rose-500" />
                              )}
                            </div>
                          </div>
                          <p className="text-zinc-500 text-xs font-light italic font-serif">
                            {match.location || 'Global'}
                          </p>
                          <button className="w-full py-4 bg-white/5 hover:bg-white text-zinc-400 hover:text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] transition-all border border-white/10">
                            View Profile
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </section>

                <div className="space-y-12">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {[
                    { label: 'Active Requests', value: requests.length, icon: Heart, color: 'text-rose-500', bg: 'bg-rose-500/10' },
                    { label: 'Ongoing Orders', value: orders.length, icon: Briefcase, color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
                    { label: 'Reviews Given', value: 0, icon: Star, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                  ].map((stat, i) => (
                    <div key={i} className="bg-zinc-900/40 backdrop-blur-3xl p-8 rounded-[40px] border border-white/10 shadow-2xl group hover:border-white/20 transition-all">
                      <div className={`${stat.color} ${stat.bg} w-12 h-12 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform`}>
                        <stat.icon className="w-6 h-6" />
                      </div>
                      <div className="text-4xl font-display font-light text-white mb-1">{stat.value}</div>
                      <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">{stat.label}</div>
                    </div>
                  ))}
                </div>

                {/* Hero Banner */}
                <div className="relative bg-zinc-900 p-12 md:p-16 rounded-[48px] text-white overflow-hidden shadow-2xl border border-white/5">
                  <div className="absolute inset-0 bg-gradient-to-br from-rose-500/20 to-indigo-500/20 opacity-50"></div>
                  <div className="relative z-10 max-w-lg space-y-8">
                    <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter leading-tight">Find your perfect companion today.</h2>
                    <p className="text-zinc-400 text-lg font-light italic font-serif leading-relaxed">Browse our curated marketplace of verified professional companions and create unforgettable memories.</p>
                    <div className="flex flex-wrap gap-4">
                      <button 
                        onClick={() => navigate('/marketplace')}
                        className="px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all flex items-center gap-3 shadow-xl shadow-white/5"
                      >
                        Explore Marketplace <ArrowRight className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setShowPostModal(true)}
                        className="px-10 py-5 bg-white/10 backdrop-blur-md text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/20 transition-all border border-white/10"
                      >
                        Post a Request
                      </button>
                    </div>
                  </div>
                  <Heart className="absolute right-[-40px] bottom-[-40px] w-64 h-64 md:w-96 md:h-96 text-white/5 -rotate-12" />
                </div>

                {/* Recent Activity Section */}
                <div className="space-y-8">
                  <div className="flex items-center gap-6">
                    <h2 className="text-3xl font-display font-light tracking-tight text-white">Recent Requests</h2>
                    <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {requests.slice(0, 3).map((req) => (
                      <div key={req.id} className="bg-zinc-900/40 backdrop-blur-3xl p-8 rounded-[32px] border border-white/10 flex items-center justify-between group hover:bg-zinc-900/60 transition-all">
                        <div className="space-y-2">
                          <h3 className="text-xl font-display font-light text-white group-hover:text-rose-500 transition-colors">{req.title}</h3>
                          <div className="flex items-center gap-4 text-xs text-zinc-500 font-medium">
                            <span className="px-3 py-1 bg-white/5 rounded-full border border-white/5">{req.category}</span>
                            <span>${req.budget}</span>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleViewProposals(req)}
                          className="px-6 py-3 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all border border-white/5"
                        >
                          View Proposals
                        </button>
                      </div>
                    ))}
                    {requests.length === 0 && (
                      <div className="text-center py-20 bg-zinc-900/20 rounded-[40px] border border-dashed border-white/10">
                        <p className="text-zinc-600 uppercase tracking-[0.3em] text-[10px] font-bold">No active requests</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>)}

          {activeTab === 'requests' && (
            <div className="space-y-12">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-8">
                <div>
                  <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white">My Requests</h2>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-4">Active project inquiries</p>
                </div>
                <button 
                  onClick={() => setShowPostModal(true)}
                  className="w-full sm:w-auto px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 flex items-center justify-center gap-3"
                >
                  <Plus className="w-4 h-4" /> Post New Request
                </button>
              </div>

              {requests.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {requests.map(req => (
                    <div key={req.id} className="bg-white/5 p-10 md:p-12 rounded-[48px] border border-white/10 hover:bg-white/[0.07] transition-all group relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 blur-[60px] -z-10"></div>
                      <div className="flex justify-between items-start mb-8">
                        <span className="px-4 py-1.5 bg-white/5 text-zinc-400 text-[8px] uppercase tracking-[0.2em] rounded-full border border-white/10 font-bold">
                          {req.category}
                        </span>
                        <div className="text-right">
                          <div className="text-3xl font-display text-white tracking-tighter">${req.budget}</div>
                          <div className="text-[8px] uppercase tracking-[0.2em] text-zinc-500 font-bold mt-1">{req.budget_type}</div>
                        </div>
                      </div>
                      <h3 className="text-2xl font-display font-light text-white mb-4 group-hover:text-rose-500 transition-colors tracking-tight">{req.title}</h3>
                      <p className="text-zinc-500 text-sm line-clamp-2 font-light italic font-serif mb-8 leading-relaxed">{req.description}</p>
                      <div className="flex items-center justify-between pt-8 border-t border-white/5">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${req.status === 'active' ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.4)]' : 'bg-zinc-700'}`} />
                          <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">{req.status}</span>
                        </div>
                        <button 
                          onClick={() => handleViewProposals(req)}
                          className="text-white text-[10px] font-bold uppercase tracking-[0.3em] flex items-center gap-2 group-hover:gap-4 transition-all"
                        >
                          View Proposals <ArrowRight className="w-4 h-4 text-rose-500" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white/5 rounded-[48px] border border-white/10 p-24 text-center space-y-8 shadow-2xl">
                  <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-700 border border-white/5">
                    <Heart className="w-12 h-12" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-3xl font-display font-light text-white tracking-tight">No requests found</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">Share your requirements with the community to receive tailored proposals from elite professionals.</p>
                  </div>
                  <button 
                    onClick={() => setShowPostModal(true)}
                    className="px-12 py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                  >
                    Create Your First Request
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Proposals Modal */}
          <AnimatePresence>
            {showProposalsModal && selectedRequest && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowProposalsModal(false)}
                  className="absolute inset-0 bg-black/80 backdrop-blur-xl"
                />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[48px] p-8 md:p-16 shadow-2xl overflow-hidden max-h-[80vh] flex flex-col"
                >
                  <div className="flex justify-between items-center mb-12">
                    <div>
                      <h2 className="text-4xl font-display font-light tracking-tighter text-white">Proposals & AI Insights</h2>
                      <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-2">{selectedRequest.title}</p>
                    </div>
                    <button onClick={() => setShowProposalsModal(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors border border-white/5 text-zinc-400">
                      <XCircle className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-2 space-y-12 custom-scrollbar">
                    {/* AI Recommendations Section */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-3">
                        <Sparkles className="w-5 h-5 text-rose-500" />
                        <h3 className="text-xl font-display font-light text-white">AI Recommended Matches</h3>
                      </div>
                      
                      {recommending ? (
                        <div className="p-8 bg-white/5 rounded-[32px] border border-white/10 border-dashed text-center">
                          <div className="w-8 h-8 border-2 border-rose-500/20 border-t-rose-500 rounded-full animate-spin mx-auto mb-4" />
                          <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold">Analyzing elite providers...</p>
                        </div>
                      ) : aiRecommendations.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4">
                          {aiRecommendations.map((gig) => (
                            <div key={gig.id} className="p-6 bg-rose-500/5 rounded-[32px] border border-rose-500/20 space-y-4">
                              <div className="flex justify-between items-start">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 bg-zinc-800 rounded-2xl overflow-hidden border border-white/5">
                                    {gig.seller_avatar && <img src={gig.seller_avatar} alt="" className="w-full h-full object-cover" />}
                                  </div>
                                  <div>
                                    <div className="font-bold text-white text-sm">{gig.seller_name}</div>
                                    <div className="text-[8px] text-rose-500 uppercase tracking-[0.2em] font-bold">{gig.title}</div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-xl font-display text-white">${gig.price}</div>
                                </div>
                              </div>
                              <p className="text-zinc-400 text-xs font-light italic font-serif leading-relaxed">
                                <Sparkles className="w-3 h-3 inline mr-2 text-rose-500" />
                                {gig.aiReason}
                              </p>
                              <button 
                                onClick={() => navigate(`/gig/${gig.id}`)}
                                className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl text-[8px] font-bold uppercase tracking-[0.2em] transition-all border border-white/10"
                              >
                                View Service Details
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 bg-white/5 rounded-[32px] border border-white/10 text-center">
                          <p className="text-zinc-600 text-[10px] uppercase tracking-[0.2em] font-bold">No AI matches found for this specific criteria</p>
                        </div>
                      )}
                    </div>

                    <div className="h-px bg-white/5" />

                    {/* Proposals Section */}
                    <div className="space-y-6">
                      <div className="flex items-center gap-3">
                        <MessageSquare className="w-5 h-5 text-indigo-500" />
                        <h3 className="text-xl font-display font-light text-white">Direct Proposals</h3>
                      </div>
                      
                      {proposalsLoading ? (
                        <div className="py-20 text-center text-zinc-600 italic font-serif">Curating proposals...</div>
                      ) : proposals.length > 0 ? (
                        proposals.map(proposal => (
                        <div key={proposal.id} className="p-8 bg-white/5 rounded-[40px] border border-white/10 space-y-6 group hover:bg-white/[0.07] transition-all">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-4">
                              <div className="w-14 h-14 bg-zinc-800 rounded-2xl overflow-hidden border border-white/5">
                                {proposal.seller_avatar && <img src={proposal.seller_avatar} alt="" className="w-full h-full object-cover" />}
                              </div>
                              <div>
                                <div className="font-bold text-white text-lg">{proposal.seller_name}</div>
                                <div className="flex items-center gap-2">
                                  <div className="text-[10px] text-rose-500 uppercase tracking-[0.2em] font-bold">
                                    {getRankLabel(proposal.seller_rank_level || 0)}
                                  </div>
                                  {proposal.seller_kyc_status === 'verified' && (
                                    <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                                      <ShieldCheck className="w-2.5 h-2.5 text-emerald-500" />
                                      <span className="text-[8px] text-emerald-500 font-bold uppercase tracking-tighter">Verified</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-display text-white">${proposal.bid_amount}</div>
                              <div className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Proposal Bid</div>
                            </div>
                          </div>
                          <p className="text-zinc-400 text-sm font-light leading-relaxed italic font-serif">{proposal.cover_letter}</p>
                          <div className="flex gap-4 pt-4">
                            <button 
                              onClick={() => handleAcceptProposal(proposal)}
                              className="flex-1 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                            >
                              Accept & Secure
                            </button>
                            <button 
                              onClick={() => navigate(`/chat/${proposal.seller_id}`)}
                              className="px-8 py-5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/5 transition-all"
                            >
                              Message
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-20 text-center text-zinc-600 italic font-serif">No proposals received yet.</div>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
          {activeTab === 'orders' && (
            <div className="space-y-12 md:space-y-16">
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white">My Orders</h2>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-4">Active & Completed Projects</p>
                </div>
              </div>
              
              {orders.length > 0 ? (
                <div className="grid grid-cols-1 gap-8">
                  {orders.map(order => (
                    <div key={order.id} className="bg-white/5 p-10 md:p-12 rounded-[48px] border border-white/10 hover:bg-white/[0.07] transition-all group relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[100px] -z-10"></div>
                      <div className="flex flex-col md:flex-row justify-between gap-12">
                        <div className="flex gap-10">
                          <div className="w-32 h-32 md:w-40 md:h-40 bg-zinc-900 rounded-[40px] overflow-hidden flex-shrink-0 border border-white/5 shadow-2xl">
                            {order.gig_image ? <img src={order.gig_image} alt="" className="w-full h-full object-cover" /> : <ShoppingBag className="w-16 h-16 text-zinc-800 m-auto" />}
                          </div>
                          <div className="space-y-6">
                            <div>
                              <h3 className="font-display text-3xl text-white tracking-tight leading-tight">{order.gig_title || 'Custom Offer'}</h3>
                              <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold mt-2">Order ID: #{order.id.slice(0, 8)}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-zinc-800 rounded-2xl border border-white/5 flex items-center justify-center text-zinc-500">
                                <User className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-zinc-500 text-[10px] uppercase tracking-[0.1em] font-bold">Service Provider</p>
                                <p className="text-white font-medium">{order.seller_name}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-6 mt-8">
                              <div className="flex flex-col">
                                <span className="text-zinc-500 text-[8px] uppercase tracking-[0.2em] font-bold mb-1">Investment</span>
                                <span className="text-4xl font-display text-white tracking-tighter">${order.amount}</span>
                              </div>
                              <div className="flex flex-col">
                                <span className="text-zinc-500 text-[8px] uppercase tracking-[0.2em] font-bold mb-1">Status</span>
                                <span className={`px-4 py-1.5 rounded-full text-[8px] font-bold uppercase tracking-[0.2em] border ${
                                  order.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]' :
                                  order.status === 'active' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.1)]' :
                                  order.status === 'pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                                  'bg-white/5 text-zinc-500 border-white/10'
                                }`}>
                                  {order.status}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col justify-center gap-4 min-w-[240px]">
                          {order.status === 'delivered' && (
                            <>
                              <button 
                                onClick={() => handleAcceptDelivery(order.id)}
                                className="w-full py-5 bg-emerald-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-500/10"
                              >
                                Accept Delivery
                              </button>
                              <button 
                                onClick={() => {
                                  setSelectedOrderForDispute(order);
                                  setShowDisputeModal(true);
                                }}
                                className="w-full py-5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-rose-500/20 transition-all"
                              >
                                Dispute Order
                              </button>
                            </>
                          )}
                          {order.status === 'completed' && !order.reviewed && (
                            <button 
                              onClick={() => {
                                setSelectedOrderForReview(order);
                                setShowReviewModal(true);
                              }}
                              className="w-full py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                            >
                              Leave Review
                            </button>
                          )}
                          <button 
                            onClick={() => navigate(`/chat/${order.seller_id}`)}
                            className="w-full py-5 bg-white/5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/10 transition-all"
                          >
                            Message Provider
                          </button>
                        </div>
                      </div>

                      {order.delivery_content && (
                        <div className="mt-10 p-8 bg-zinc-900/40 rounded-[32px] border border-white/10">
                          <h4 className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold mb-4">Delivery Note from Seller:</h4>
                          <p className="text-zinc-400 text-sm font-light italic font-serif leading-relaxed">
                            {order.delivery_content}
                          </p>
                        </div>
                      )}

                      <div className="mt-12 pt-12 border-t border-white/5">
                        <MilestoneManager 
                          orderId={order.id} 
                          role="finder" 
                          onStatusChange={fetchData}
                        />
                      </div>

                      {order.status === 'active' && (
                        <SafetyProtocol 
                          order={order} 
                          user={user} 
                          onUpdate={fetchData}
                        />
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white/5 rounded-[48px] border border-white/10 p-24 text-center space-y-8 shadow-2xl">
                  <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-700 border border-white/5">
                    <ShoppingBag className="w-12 h-12" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-3xl font-display font-light text-white tracking-tight">No orders found</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">Your active projects and service history will appear here once you've secured a provider.</p>
                  </div>
                  <button 
                    onClick={() => navigate('/marketplace')}
                    className="px-12 py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                  >
                    Explore Services
                  </button>
                </div>
              )}
            </div>
          )}
            {activeTab === 'favorites' && (
              <div className="space-y-12">
                <div className="flex items-center gap-6">
                  <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white italic">Saved <span className="text-rose-500">Profiles</span></h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
                </div>

                {favoritesLoading ? (
                  <div className="flex items-center justify-center py-24">
                    <Loader2 className="w-12 h-12 text-rose-500 animate-spin" />
                  </div>
                ) : favorites.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {favorites.map((fav) => (
                      <motion.div 
                        key={fav.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        onClick={() => navigate(`/profile/${fav.target_id}`)}
                        className="group relative bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-8 hover:border-rose-500/30 transition-all cursor-pointer overflow-hidden shadow-2xl"
                      >
                        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                        <div className="relative z-10 space-y-6">
                          <div className="flex items-center gap-6">
                            <div className="w-20 h-20 rounded-[32px] overflow-hidden border border-white/10 shadow-2xl">
                              {fav.avatar_url ? (
                                <img src={fav.avatar_url} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-zinc-500">
                                  <User className="w-8 h-8" />
                                </div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <h3 className="text-xl font-display font-light text-white tracking-tight">{fav.name}</h3>
                              <p className="text-[10px] text-rose-500 uppercase tracking-[0.3em] font-bold">{fav.category || 'Elite Provider'}</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-between pt-6 border-t border-white/5">
                            <div className="flex items-center gap-2">
                              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                              <span className="text-[10px] text-white font-bold uppercase tracking-widest">{fav.rating || '5.0'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-zinc-500">
                              <Clock className="w-3 h-3" />
                              <span className="text-[10px] uppercase tracking-widest font-bold">Saved {new Date(fav.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white/5 rounded-[48px] border border-white/10 p-24 text-center space-y-8 shadow-2xl">
                    <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-700 border border-white/5">
                      <Heart className="w-12 h-12" />
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-3xl font-display font-light text-white tracking-tight">Your collection is empty</h3>
                      <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">Save profiles that catch your eye to easily find them later.</p>
                    </div>
                    <button 
                      onClick={() => navigate('/marketplace')}
                      className="px-12 py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                    >
                      Explore Marketplace
                    </button>
                  </div>
                )}
              </div>
            )}
            {activeTab === 'verification' && (
              <div className="space-y-12">
                <div className="flex items-center gap-6">
                  <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white">Verification Center</h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  {/* Identity Verification */}
                  <div className="bg-white/5 p-12 rounded-[48px] border border-white/10 shadow-2xl relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 to-transparent opacity-50"></div>
                    <div className="relative z-10 space-y-8">
                      <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                        <ShieldCheck className="w-8 h-8 text-rose-500" />
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-3xl font-display font-light text-white tracking-tight">Identity Verification</h3>
                        <p className="text-zinc-500 text-sm font-light italic font-serif leading-relaxed">
                          Verify your identity to increase trust and unlock advanced platform features. We use Stripe Identity for secure, encrypted verification.
                        </p>
                      </div>

                      <div className="pt-8 border-t border-white/5 space-y-6">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">ID Status:</span>
                          <div className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                            verificationStatus === 'verified' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                            verificationStatus === 'requires_input' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                            'bg-white/5 text-zinc-500 border-white/10'
                          }`}>
                            {verificationStatus === 'verified' ? 'Verified' : 
                             verificationStatus === 'requires_input' ? 'Action Required' : 
                             verificationStatus === 'processing' ? 'Processing' : 'Unverified'}
                          </div>
                        </div>

                        {verificationStatus !== 'verified' ? (
                          <button 
                            onClick={handleStartVerification}
                            disabled={verificationLoading}
                            className="w-full py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 flex items-center justify-center gap-3 disabled:opacity-50"
                          >
                            {verificationLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>Start ID Verification <ArrowRight className="w-4 h-4" /></>
                            )}
                          </button>
                        ) : (
                          <div className="p-6 bg-emerald-500/5 rounded-3xl border border-emerald-500/10 text-center">
                            <p className="text-emerald-500 text-xs font-medium">Your identity is verified.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Payment Verification */}
                  <div className="bg-white/5 p-12 rounded-[48px] border border-white/10 shadow-2xl relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-50"></div>
                    <div className="relative z-10 space-y-8">
                      <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                        <CreditCard className="w-8 h-8 text-indigo-500" />
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-3xl font-display font-light text-white tracking-tight">Payment Verification</h3>
                        <p className="text-zinc-500 text-sm font-light italic font-serif leading-relaxed">
                          Verify your payment method to show providers you are a serious client. Verified finders receive 3x more proposals.
                        </p>
                      </div>

                      <div className="pt-8 border-t border-white/5 space-y-6">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Payment Status:</span>
                          <div className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                            user.payment_verified ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-white/5 text-zinc-500 border-white/10'
                          }`}>
                            {user.payment_verified ? 'Verified' : 'Unverified'}
                          </div>
                        </div>

                        {!user.payment_verified && (
                          <button 
                            onClick={handleVerifyPayment}
                            disabled={verifyingPayment}
                            className="w-full py-6 bg-indigo-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-indigo-600 transition-all shadow-xl shadow-indigo-500/20 flex items-center justify-center gap-3 disabled:opacity-50"
                          >
                            {verifyingPayment ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>Verify Payment Method <ArrowRight className="w-4 h-4" /></>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'notifications' && (
              <SystemNotifications userId={user.id} />
            )}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {showDisputeModal && selectedOrderForDispute && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDisputeModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-xl bg-zinc-900 border border-white/10 rounded-[48px] p-12 shadow-2xl overflow-hidden"
            >
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-3xl font-display font-light text-white tracking-tighter">Open Dispute</h3>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-2">Order #{selectedOrderForDispute.id.slice(0, 8)}</p>
                </div>
                <button onClick={() => setShowDisputeModal(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors">
                  <XCircle className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-8">
                <div className="p-8 bg-rose-500/5 rounded-3xl border border-rose-500/10 space-y-4">
                  <h4 className="text-[10px] uppercase tracking-[0.2em] text-rose-500 font-bold">Reason for Dispute</h4>
                  <p className="text-xs text-zinc-500 italic font-serif">Explain why the delivery does not meet your expectations. Our team will review the dispute.</p>
                  <textarea 
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    placeholder="Provide detailed reasons for your dispute..."
                    className="w-full h-32 bg-black/20 border border-white/10 rounded-2xl p-6 text-white text-sm font-light focus:outline-none focus:border-rose-500/50 resize-none transition-all"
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
                    onClick={handleDisputeOrder}
                    disabled={!disputeReason}
                    className="flex-1 py-5 bg-rose-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-rose-600 transition-all shadow-xl shadow-rose-500/10 disabled:opacity-50"
                  >
                    Submit Dispute
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPostModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPostModal(false)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 rounded-[48px] p-12 md:p-16 shadow-2xl overflow-hidden border border-white/10"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 blur-[100px] -z-10"></div>
              <h2 className="text-4xl font-display font-light mb-12 tracking-tighter text-white">Post a Request</h2>
              <form onSubmit={handlePostRequest} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Project Title</label>
                  <input 
                    required
                    value={newRequest.title}
                    onChange={(e) => setNewRequest({...newRequest, title: e.target.value})}
                    className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700" 
                    placeholder="e.g. Seeking an Elegant Companion for a Gala" 
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Project Description</label>
                  <textarea 
                    required
                    value={newRequest.description}
                    onChange={(e) => setNewRequest({...newRequest, description: e.target.value})}
                    rows={4} 
                    className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none text-white placeholder:text-zinc-700" 
                    placeholder="Provide details about the occasion, expectations, and any specific requirements..." 
                  />
                </div>
                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Budget ($)</label>
                    <input 
                      required
                      type="number" 
                      value={newRequest.budget}
                      onChange={(e) => setNewRequest({...newRequest, budget: e.target.value})}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700" 
                      placeholder="500" 
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Category</label>
                    <select 
                      value={newRequest.category}
                      onChange={(e) => setNewRequest({...newRequest, category: e.target.value})}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all appearance-none text-white"
                    >
                      <option>Events</option>
                      <option>Companionship</option>
                      <option>Relationship</option>
                      <option>FWB</option>
                      <option>Linkup</option>
                      <option>Travel</option>
                      <option>Virtual</option>
                      <option>Dinner Date</option>
                      <option>Wedding Plus One</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={() => setShowPostModal(false)}
                    className="flex-1 px-10 py-5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={postLoading}
                    className="flex-[2] px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 disabled:opacity-50"
                  >
                    {postLoading ? 'Publishing...' : 'Publish Request'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ReviewModal 
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        order={selectedOrderForReview}
        onSubmit={handleReviewSubmit}
      />
    </div>
  );
}

function SellerDashboard({ 
  user, 
  activeTab, 
  setActiveTab,
  stripeStatus,
  handleStripeConnect,
  stripeOnboardingLoading
}: any) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [gigs, setGigs] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [proposals, setProposals] = useState<any[]>([]);
  const [showGigModal, setShowGigModal] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationResults, setOptimizationResults] = useState<any[]>([]);
  const [showOptimizerModal, setShowOptimizerModal] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);
  const [safeWord, setSafeWord] = useState('');
  const [isSavingSafeWord, setIsSavingSafeWord] = useState(false);
  const [gigStep, setGigStep] = useState(1);
  const [gigLoading, setGigLoading] = useState(false);
  const [newGig, setNewGig] = useState({
    title: '',
    description: '',
    category: 'Events',
    skills: '',
    expertise: '',
    tags: [] as string[],
    pricingType: 'one-tier' as 'one-tier' | 'three-tier',
    pricing: {
      basic: { price: '', delivery: '', description: '' },
      standard: { price: '', delivery: '', description: '' },
      premium: { price: '', delivery: '', description: '' }
    },
    media: [] as { url: string, type: 'photo' | 'video' }[],
    requirements: [] as string[],
    faqs: [] as { question: string, answer: string }[]
  });
  const [availableRequests, setAvailableRequests] = useState<any[]>([]);
  const [selectedRequestForProposal, setSelectedRequestForProposal] = useState<any>(null);
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [proposalData, setProposalData] = useState({
    coverLetter: '',
    bidAmount: '',
    deliveryDays: ''
  });
  const [draftingProposal, setDraftingProposal] = useState(false);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<string>('none');
  const [withdrawalMethods, setWithdrawalMethods] = useState({
    stripe: true,
    paypal: { enabled: false, email: '' },
    payoneer: { enabled: false, email: '' }
  });
  const [savingWithdrawal, setSavingWithdrawal] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [dailyMatches, setDailyMatches] = useState<any[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [currentVibe, setCurrentVibe] = useState(user.current_vibe || 'Chill');
  const [updatingVibe, setUpdatingVibe] = useState(false);
  const [tips, setTips] = useState<any[]>([]);
  const [tipsLoading, setTipsLoading] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedOrderForDelivery, setSelectedOrderForDelivery] = useState<any>(null);
  const [deliveryContent, setDeliveryContent] = useState('');
  const [delivering, setDelivering] = useState(false);

  const vibes = ['Romantic', 'Professional', 'Adventurous', 'Chill', 'Excited', 'Mysterious'];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const getConciergeMessage = () => {
    switch (currentVibe) {
      case 'Romantic': return "Your charm is working. New admirers are browsing your profile.";
      case 'Professional': return "Opportunities are knocking. Your expertise is in high demand.";
      case 'Adventurous': return "New requests for excitement just came in. Ready to respond?";
      case 'Chill': return "A steady night ahead. Perfect time to polish your gigs.";
      case 'Excited': return "Your profile is buzzing! High engagement detected.";
      case 'Mysterious': return "Keep them guessing. Your allure is drawing attention.";
      default: return "The community is active tonight. Your concierge is ready.";
    }
  };

  const nextGigStep = () => setGigStep(prev => Math.min(prev + 1, 6));
  const prevGigStep = () => setGigStep(prev => Math.max(prev - 1, 1));

  useEffect(() => {
    fetchGigs();
    fetchOrders();
    fetchProposals();
    fetchAvailableRequests();
    checkVerificationStatus();
    fetchDailyMatches();
    fetchTips();
    if (user.withdrawal_methods) {
      try {
        const methods = typeof user.withdrawal_methods === 'string' 
          ? JSON.parse(user.withdrawal_methods) 
          : user.withdrawal_methods;
        setWithdrawalMethods(prev => ({ ...prev, ...methods }));
      } catch (e) {
        console.error('Error parsing withdrawal methods', e);
      }
    }
  }, []);

  const handleSaveWithdrawalMethods = async () => {
    setSavingWithdrawal(true);
    try {
      const res = await fetch(`/api/users/${user.id}/withdrawal-methods`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ withdrawalMethods })
      });
      if (res.ok) {
        alert('Withdrawal methods updated');
        refreshUser();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSavingWithdrawal(false);
    }
  };

  const handleVerifyPayment = async () => {
    setVerifyingPayment(true);
    try {
      const res = await fetch(`/api/users/${user.id}/verify-payment`, {
        method: 'PUT'
      });
      if (res.ok) {
        alert('Payment system verified successfully');
        window.location.reload();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setVerifyingPayment(false);
    }
  };

  const checkVerificationStatus = async () => {
    try {
      const res = await fetch(`/api/stripe/verification-status/${user.id}`);
      const data = await res.json();
      setVerificationStatus(data.status);
    } catch (e) {
      console.error(e);
    }
  };

  const handleStartVerification = async () => {
    setVerificationLoading(true);
    try {
      const res = await fetch('/api/stripe/create-verification-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      const data = await res.json();
      if (data.url) {
        window.open(data.url, '_blank');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setVerificationLoading(false);
    }
  };

  const fetchAvailableRequests = async () => {
    try {
      const res = await fetch('/api/requests');
      const data = await res.json();
      // Only show active requests that aren't the user's own (though as a seller they shouldn't have any, but good practice)
      setAvailableRequests(data.filter((r: any) => r.status === 'open'));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTips = async () => {
    setTipsLoading(true);
    try {
      const res = await fetch(`/api/tips/${user.id}`);
      const data = await res.json();
      setTips(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setTipsLoading(false);
    }
  };

  const fetchDailyMatches = async () => {
    setLoadingMatches(true);
    try {
      const res = await fetch(`/api/users/${user.id}/daily-matches`);
      const data = await res.json();
      setDailyMatches(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setDailyMatches([]);
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleUpdateVibe = async (vibe: string) => {
    setUpdatingVibe(true);
    try {
      const res = await fetch(`/api/users/${user.id}/vibe`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vibe })
      });
      if (res.ok) {
        setCurrentVibe(vibe);
        refreshUser();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingVibe(false);
    }
  };

  const fetchGigs = async () => {
    try {
      const res = await fetch(`/api/gigs?sellerId=${user.id}`);
      const data = await res.json();
      setGigs(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch(`/api/orders?sellerId=${user.id}`);
      const data = await res.json();
      setOrders(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProposals = async () => {
    try {
      const res = await fetch(`/api/proposals?sellerId=${user.id}`);
      const data = await res.json();
      setProposals(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeliverOrder = async () => {
    if (!selectedOrderForDelivery || deliveryContent.length < 500) {
      alert("Please provide a delivery summary of at least 500 characters.");
      return;
    }
    setDelivering(true);
    try {
      const res = await fetch(`/api/orders/${selectedOrderForDelivery.id}/deliver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: deliveryContent })
      });
      if (res.ok) {
        setShowDeliveryModal(false);
        setDeliveryContent('');
        fetchOrders();
      } else {
        const data = await res.json();
        alert(data.error || "Delivery failed");
      }
    } catch (e) {
      console.error(e);
      alert("An error occurred");
    } finally {
      setDelivering(false);
    }
  const handleSaveSafeWord = async () => {
    setIsSavingSafeWord(true);
    try {
      const res = await fetch(`/api/users/${user.id}/safeword`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ safeWord })
      });
      if (res.ok) {
        alert('Safe word updated successfully.');
        setShowSafetyModal(false);
        refreshUser();
      }
    } catch (error) {
      console.error('Failed to save safe word:', error);
    } finally {
      setIsSavingSafeWord(false);
    }
  };

  const handleOptimizeProfile = async () => {
    setIsOptimizing(true);
    try {
      const suggestions = await aiService.optimizeProfile(user, gigs);
      setOptimizationResults(suggestions);
      setShowOptimizerModal(true);
    } catch (error) {
      console.error('Optimization failed:', error);
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateGig = async () => {
    setModerationError(null);
    setGigLoading(true);
    try {
      // AI Moderation
      const moderation = await aiService.moderateContent(`${newGig.title} ${newGig.description}`);
      if (!moderation.isSafe) {
        setModerationError(moderation.reason);
        setGigLoading(false);
        return;
      }

      const res = await fetch('/api/gigs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: user.id,
          ...newGig,
          price: newGig.pricingType === 'one-tier' ? parseFloat(newGig.pricing.basic.price) : parseFloat(newGig.pricing.standard.price)
        })
      });
      if (res.ok) {
        setShowGigModal(false);
        setGigStep(1);
        fetchGigs();
        setNewGig({
          title: '', description: '', category: 'Events', skills: '', expertise: '', tags: [],
          pricingType: 'one-tier',
          pricing: {
            basic: { price: '', delivery: '', description: '' },
            standard: { price: '', delivery: '', description: '' },
            premium: { price: '', delivery: '', description: '' }
          },
          media: [], requirements: [], faqs: []
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGigLoading(false);
    }
  };

  const handleDraftProposal = async () => {
    if (!selectedRequestForProposal) return;
    setDraftingProposal(true);
    try {
      const draft = await aiService.draftProposal(user, selectedRequestForProposal);
      setProposalData(prev => ({ ...prev, coverLetter: draft }));
    } catch (e) {
      console.error(e);
    } finally {
      setDraftingProposal(false);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setModerationError(null);
    setGigLoading(true);
    try {
      // AI Moderation
      const moderation = await aiService.moderateContent(proposalData.coverLetter);
      if (!moderation.isSafe) {
        setModerationError(moderation.reason);
        setGigLoading(false);
        return;
      }

      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedRequestForProposal.id,
          sellerId: user.id,
          coverLetter: proposalData.coverLetter,
          bidAmount: parseFloat(proposalData.bidAmount),
          deliveryDays: parseInt(proposalData.deliveryDays)
        })
      });
      if (res.ok) {
        setShowProposalModal(false);
        fetchProposals();
        setProposalData({ coverLetter: '', bidAmount: '', deliveryDays: '' });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGigLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12 font-sans pt-24 md:pt-32">
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
        {/* Sidebar */}
        <div className="w-full lg:w-72 space-y-4 md:space-y-6">
          <div className="p-6 md:p-8 bg-white/5 rounded-[32px] md:rounded-[40px] border border-white/10 shadow-2xl text-center relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-b from-rose-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-zinc-900 rounded-2xl md:rounded-3xl flex items-center justify-center text-white mx-auto mb-4 border border-white/10 shadow-2xl overflow-hidden">
                {user.avatar_url ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" /> : <User className="w-8 h-8 md:w-10 md:h-10" />}
              </div>
              <h3 className="font-display text-lg md:text-xl tracking-tight text-white">{user.name || 'User'}</h3>
              
              <div className="flex flex-col items-center gap-2 mt-3">
                <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10">
                  <span className="text-[8px] text-emerald-500 uppercase tracking-widest font-bold">
                    {getRankLabel(user.rank_level || 0)}
                  </span>
                </div>
              </div>

              {user.subscription_tier === 'black_card' && (
                <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20">
                  <Gem className="w-3 h-3 text-rose-500" />
                  <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">Black Card Member</span>
                </div>
              )}

              <div className="flex items-center justify-center gap-2 mt-3">
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">Elite Provider</span>
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              </div>
            </div>
          </div>

          <div className="flex lg:flex-col overflow-x-auto no-scrollbar gap-2 pb-2 lg:pb-0">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'overview' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <LayoutDashboard className="w-4 h-4 md:w-5 md:h-5" /> Overview
            </button>
            <button 
              onClick={() => setActiveTab('requests')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'requests' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <Sparkles className="w-4 h-4 md:w-5 md:h-5" /> Browse Requests
            </button>
            <button 
              onClick={() => setActiveTab('gigs')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'gigs' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <Briefcase className="w-4 h-4 md:w-5 md:h-5" /> My Gigs
            </button>
            <button 
              onClick={() => setActiveTab('proposals')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'proposals' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <MessageSquare className="w-4 h-4 md:w-5 md:h-5" /> Proposals
            </button>
            <button 
              onClick={() => setActiveTab('orders')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'orders' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <ShoppingBag className="w-4 h-4 md:w-5 md:h-5" /> Orders
            </button>
            <button 
              onClick={() => setActiveTab('earnings')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'earnings' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <DollarSign className="w-4 h-4 md:w-5 md:h-5" /> Earnings
            </button>
            <button 
              onClick={() => setActiveTab('wallet')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'wallet' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <WalletIcon className="w-4 h-4 md:w-5 md:h-5" /> Wallet
            </button>
            <button 
              onClick={() => setActiveTab('analytics')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'analytics' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <BarChart3 className="w-4 h-4 md:w-5 md:h-5" /> Analytics
            </button>
            <button 
              onClick={() => setActiveTab('gifts')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'gifts' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <Gem className="w-4 h-4 md:w-5 md:h-5" /> Gifts
            </button>
            <button 
              onClick={() => setActiveTab('availability')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'availability' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <Calendar className="w-4 h-4 md:w-5 md:h-5" /> Availability
            </button>
            <button 
              onClick={() => setActiveTab('notifications')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'notifications' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <Bell className="w-4 h-4 md:w-5 md:h-5" /> Alerts
            </button>
            <button 
              onClick={() => setActiveTab('verification')}
              className={`flex-shrink-0 lg:w-full flex items-center gap-3 md:gap-4 px-5 md:px-6 py-3 md:py-4 rounded-xl md:rounded-2xl transition-all font-bold text-[10px] md:text-xs uppercase tracking-[0.3em] ${activeTab === 'verification' ? 'bg-white text-black shadow-xl shadow-white/5' : 'text-zinc-500 hover:text-white hover:bg-white/5'}`}
            >
              <ShieldCheck className="w-4 h-4 md:w-5 md:h-5" /> Verification
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-6 md:space-y-8">
          {activeTab === 'overview' && (
            <div className="space-y-12">
              {/* Concierge Header */}
              <div className="space-y-4">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col md:flex-row md:items-end justify-between gap-6"
                >
                  <div className="space-y-2">
                    <h1 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">
                      {getGreeting()}, <span className="text-rose-500">{(user.name || 'User').split(' ')[0]}</span>.
                    </h1>
                    <p className="text-zinc-500 text-lg font-light italic font-serif">
                      {getConciergeMessage()}
                    </p>
                  </div>

                  {/* Vibe Selector */}
                  <div className="bg-white/5 p-4 rounded-[32px] border border-white/10 flex items-center gap-4">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold ml-4">Current Vibe:</span>
                    <div className="flex gap-2">
                      {vibes.map(v => (
                        <button
                          key={v}
                          onClick={() => handleUpdateVibe(v)}
                          disabled={updatingVibe}
                          className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-all border ${
                            currentVibe === v 
                              ? 'bg-rose-500 text-white border-rose-500 shadow-lg shadow-rose-500/20' 
                              : 'bg-white/5 text-zinc-500 border-white/10 hover:border-white/20'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Daily Matches - "For You" */}
              <section className="space-y-8">
                <div className="flex items-center gap-6">
                  <h2 className="text-2xl font-display font-light tracking-tight text-white">For You</h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
                  <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Daily Matches</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {loadingMatches ? (
                    [1, 2, 3].map(i => (
                      <div key={i} className="h-64 bg-white/5 rounded-[48px] animate-pulse border border-white/10" />
                    ))
                  ) : dailyMatches.map(match => (
                    <motion.div 
                      key={match.id}
                      whileHover={{ y: -5 }}
                      className="bg-white/5 p-8 rounded-[48px] border border-white/10 shadow-2xl relative overflow-hidden group cursor-pointer"
                      onClick={() => navigate(`/profile/${match.id}`)}
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="relative z-10 flex flex-col items-center text-center space-y-6">
                        <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-white/10 shadow-2xl group-hover:border-rose-500/50 transition-colors">
                          <img 
                            src={match.avatar_url || `https://picsum.photos/seed/${match.id}/200`} 
                            alt={match.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-xl font-display font-light text-white">{match.name}</h3>
                          <div className="flex items-center justify-center gap-2">
                            <span className="px-3 py-1 bg-white/5 rounded-full border border-white/10 text-[8px] text-zinc-400 uppercase tracking-widest">
                              {match.current_vibe || 'Chill'}
                            </span>
                            {match.verification_tier === 'verified' && (
                              <ShieldCheck className="w-3 h-3 text-rose-500" />
                            )}
                          </div>
                        </div>
                        <p className="text-zinc-500 text-xs font-light italic font-serif">
                          {match.location || 'Global'}
                        </p>
                        <button className="w-full py-4 bg-white/5 hover:bg-white text-zinc-400 hover:text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] transition-all border border-white/10">
                          View Profile
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>

              {/* Verification CTA */}
              {user.verification_level === 'none' && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-[48px] p-12 md:p-16 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 blur-[80px] -z-10"></div>
                  <div className="flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="space-y-4 text-center md:text-left">
                      <div className="flex items-center justify-center md:justify-start gap-3">
                        <ShieldCheck className="w-6 h-6 text-rose-500" />
                        <h3 className="text-3xl font-display font-light text-white tracking-tight italic">Boost Your <span className="text-rose-500">Trust Score</span></h3>
                      </div>
                      <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xl">
                        Verified profiles receive 4x more engagement and are prioritized in search results. Start your verification journey today.
                      </p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('verification')}
                      className="px-12 py-6 bg-rose-500 text-white rounded-3xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-rose-600 transition-all shadow-2xl shadow-rose-500/20 flex items-center gap-4"
                    >
                      Get Verified <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                <div className="bg-white/5 p-8 md:p-12 rounded-[48px] border border-white/10 shadow-2xl hover:bg-white/[0.07] transition-all group">
                  <div className="text-white mb-8 bg-white/5 w-14 h-14 rounded-2xl flex items-center justify-center border border-white/5 group-hover:scale-110 transition-transform"><DollarSign className="w-6 h-6" /></div>
                  <div className="text-4xl md:text-5xl font-display font-light mb-2 text-white tracking-tighter">
                    ${orders.filter(o => o.status === 'completed').reduce((acc, o) => acc + o.amount, 0).toFixed(2)}
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Total Earnings</div>
                </div>
                <div className="bg-white/5 p-8 md:p-12 rounded-[48px] border border-white/10 shadow-2xl hover:bg-white/[0.07] transition-all group">
                  <div className="text-rose-500 mb-8 bg-rose-500/10 w-14 h-14 rounded-2xl flex items-center justify-center border border-rose-500/10 group-hover:scale-110 transition-transform"><Clock className="w-6 h-6" /></div>
                  <div className="text-4xl md:text-5xl font-display font-light mb-2 text-white tracking-tighter">
                    {orders.filter(o => o.status === 'active' || o.status === 'pending').length}
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Active Orders</div>
                </div>
                <div className="bg-white/5 p-8 md:p-12 rounded-[48px] border border-white/10 shadow-2xl hover:bg-white/[0.07] transition-all group col-span-2 md:col-span-1">
                  <div className="text-emerald-500 mb-8 bg-emerald-500/10 w-14 h-14 rounded-2xl flex items-center justify-center border border-emerald-500/10 group-hover:scale-110 transition-transform"><Star className="w-6 h-6" /></div>
                  <div className="text-4xl md:text-5xl font-display font-light mb-2 text-white tracking-tighter">5.0</div>
                  <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Rating</div>
                </div>
              </div>

              <div className="bg-white/5 p-12 md:p-20 rounded-[48px] border border-white/10 text-white relative overflow-hidden group">
                <div className="relative z-10 max-w-lg space-y-8">
                  <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter leading-tight">Elevate your professional career.</h2>
                  <p className="text-zinc-400 text-lg font-light italic font-serif">Curate high-end services and respond to elite requests to build your legacy.</p>
                  <button 
                    onClick={() => setActiveTab('gigs')}
                    className="w-full sm:w-auto px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all flex items-center justify-center gap-3 shadow-xl shadow-white/5"
                  >
                    Manage My Portfolio <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <Briefcase className="absolute right-[-40px] bottom-[-40px] w-64 h-64 md:w-96 md:h-96 text-white/[0.02] -rotate-12 group-hover:rotate-0 transition-transform duration-1000" />
              </div>
            </div>
          )}

          {activeTab === 'requests' && (
            <div className="space-y-10">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl font-display font-light tracking-tighter text-white">Available Requests</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>
              
              {availableRequests.length > 0 ? (
                <div className="grid grid-cols-1 gap-8">
                  {availableRequests.map(req => (
                    <div key={req.id} className="bg-zinc-900/40 backdrop-blur-3xl p-10 rounded-[48px] border border-white/10 shadow-2xl group hover:bg-zinc-900/60 transition-all">
                      <div className="flex flex-col md:flex-row justify-between gap-10">
                        <div className="space-y-6 flex-1">
                          <div className="flex items-center gap-4">
                            <span className="px-4 py-1.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[8px] font-bold uppercase tracking-[0.2em]">
                              {req.category}
                            </span>
                            {req.finder_payment_verified && (
                              <span className="px-4 py-1.5 rounded-full bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 text-[8px] font-bold uppercase tracking-[0.2em] flex items-center gap-1.5">
                                <CreditCard className="w-3 h-3" /> Payment Verified
                              </span>
                            )}
                            <span className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold">
                              Posted {new Date(req.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 className="text-3xl font-display font-light text-white tracking-tight group-hover:text-rose-500 transition-colors">
                            {req.title}
                          </h3>
                          <p className="text-zinc-400 text-sm font-light italic font-serif leading-relaxed line-clamp-2">
                            {req.description}
                          </p>
                        </div>
                        <div className="flex flex-col justify-center items-end gap-6 min-w-[200px]">
                          <div className="text-right">
                            <p className="text-zinc-500 text-[8px] uppercase tracking-[0.2em] font-bold mb-1">Budget Range</p>
                            <p className="text-4xl font-display text-white tracking-tighter">${req.budget}</p>
                          </div>
                          <button 
                            onClick={() => {
                              setSelectedRequestForProposal(req);
                              setShowProposalModal(true);
                            }}
                            className="w-full py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                          >
                            Send Proposal
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-20 text-center space-y-8 shadow-2xl">
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-600 border border-white/5">
                    <Briefcase className="w-10 h-10" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-2xl font-display font-light text-white">No requests available</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">Check back later for new opportunities in the marketplace.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'gigs' && (
            <div className="space-y-10">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
                <div className="flex items-center gap-6 flex-1">
                  <h2 className="text-4xl font-display font-light tracking-tighter text-white">My Services</h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
                </div>
                <div className="flex flex-wrap gap-4">
                  <button 
                    onClick={handleOptimizeProfile}
                    disabled={isOptimizing}
                    className="px-8 py-4 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-rose-500/20 transition-all flex items-center gap-3 disabled:opacity-50"
                  >
                    {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    AI Profile Optimizer
                  </button>
                  <button 
                    onClick={() => setShowGigModal(true)}
                    disabled={gigs.length >= 10}
                    className="px-8 py-4 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all flex items-center gap-3 shadow-xl shadow-white/5 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" /> Create New Gig
                  </button>
                </div>
              </div>
              
              {gigs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {gigs.map((gig) => (
                    <div key={gig.id} className="bg-zinc-900/40 backdrop-blur-3xl rounded-[40px] border border-white/10 shadow-2xl overflow-hidden group">
                      <div className="aspect-video bg-zinc-800 relative overflow-hidden">
                        <img 
                          src={`https://picsum.photos/seed/${gig.id}/800/600`} 
                          alt="" 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 opacity-60 group-hover:opacity-90"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent"></div>
                        <div className="absolute top-6 right-6 bg-white/10 backdrop-blur-xl px-4 py-2 rounded-full text-[10px] uppercase tracking-[0.2em] font-bold shadow-sm text-white border border-white/10">
                          {gig.category}
                        </div>
                      </div>
                      <div className="p-8 space-y-6">
                        <h3 className="font-display text-2xl font-light tracking-tight text-white group-hover:text-rose-500 transition-colors leading-tight">
                          {gig.title}
                        </h3>
                        <div className="flex items-center justify-between pt-6 border-t border-white/5">
                          <div className="text-2xl font-display text-rose-500">${gig.price}</div>
                          <div className="flex gap-2">
                            <button className="p-4 bg-white/5 hover:bg-white/10 rounded-2xl text-zinc-400 hover:text-white transition-all border border-white/5">
                              <Edit3 className="w-5 h-5" />
                            </button>
                            <button className="p-4 bg-rose-500/10 hover:bg-rose-500/20 rounded-2xl text-rose-500 transition-all border border-rose-500/10">
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-20 text-center space-y-8 shadow-2xl">
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-600 border border-white/5">
                    <Briefcase className="w-10 h-10" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-2xl font-display font-light text-white">No services created</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">Create your first gig to showcase your professional services to potential finders.</p>
                  </div>
                  <button 
                    onClick={() => setShowGigModal(true)}
                    className="px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                  >
                    Create Your First Gig
                  </button>
                </div>
              )}
            </div>
          )}
          {activeTab === 'proposals' && (
            <div className="space-y-10">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl font-display font-light tracking-tighter text-white">My Proposals</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>
              
              {proposals.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {proposals.map(proposal => (
                    <div key={proposal.id} className="bg-zinc-900/40 backdrop-blur-3xl p-8 rounded-[40px] border border-white/10 shadow-2xl group hover:bg-zinc-900/60 transition-all">
                      <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                          <span className={`px-4 py-1.5 rounded-full text-[8px] font-bold uppercase tracking-[0.2em] border ${
                            proposal.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                            proposal.status === 'pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                            'bg-white/5 text-zinc-500 border-white/5'
                          }`}>
                            {proposal.status}
                          </span>
                          {proposal.finder_payment_verified && (
                            <div className="flex items-center gap-1 px-2 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
                              <CreditCard className="w-2.5 h-2.5 text-indigo-500" />
                              <span className="text-[8px] text-indigo-500 font-bold uppercase tracking-tighter">Verified Client</span>
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-display text-rose-500">${proposal.bid_amount}</div>
                        </div>
                      </div>
                      <h3 className="font-display text-xl font-light text-white mb-4 group-hover:text-rose-500 transition-colors">For: {proposal.request_title || 'Request'}</h3>
                      <p className="text-zinc-500 text-xs font-light italic font-serif line-clamp-3 leading-relaxed">{proposal.cover_letter}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-20 text-center space-y-8 shadow-2xl">
                  <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-600 border border-white/5">
                    <MessageSquare className="w-10 h-10" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-2xl font-display font-light text-white">No proposals yet</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">Browse requests in the marketplace and submit proposals to find new professional opportunities.</p>
                  </div>
                  <button 
                    onClick={() => navigate('/marketplace?tab=requests')}
                    className="px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                  >
                    Browse Requests
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-12">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl font-display font-light tracking-tighter text-white">Project Orders</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>
              
              {orders.length > 0 ? (
                <div className="grid grid-cols-1 gap-8">
                  {orders.map(order => (
                    <div key={order.id} className="bg-white/5 p-10 md:p-12 rounded-[48px] border border-white/10 shadow-2xl group hover:bg-white/[0.07] transition-all">
                      <div className="flex flex-col md:flex-row justify-between gap-10">
                        <div className="flex gap-8">
                          <div className="w-24 h-24 md:w-32 md:h-32 bg-zinc-900 rounded-[32px] overflow-hidden flex-shrink-0 border border-white/5">
                            {order.gig_image ? (
                              <img src={order.gig_image} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-800">
                                <ShoppingBag className="w-12 h-12" />
                              </div>
                            )}
                          </div>
                          <div className="space-y-4">
                            <h3 className="font-display text-3xl font-light text-white group-hover:text-rose-500 transition-colors tracking-tight">{order.gig_title || order.request_title || 'Custom Offer'}</h3>
                            <p className="text-zinc-500 text-xs font-light italic font-serif">Client: <span className="text-white font-medium not-italic ml-2">{order.finder_name}</span></p>
                            <div className="flex items-center gap-6 mt-6">
                              <span className="text-4xl font-display text-rose-500 tracking-tighter">${order.amount}</span>
                              <span className={`px-5 py-1.5 rounded-full text-[8px] font-bold uppercase tracking-[0.3em] border ${
                                order.status === 'completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                order.status === 'active' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' :
                                order.status === 'pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                                'bg-white/5 text-zinc-500 border-white/10'
                              }`}>
                                {order.status}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col justify-center gap-4">
                          {order.status === 'pending' && (
                            <button 
                              onClick={() => handleUpdateOrderStatus(order.id, 'active')}
                              className="px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
                            >
                              Accept Order
                            </button>
                          )}
                          {order.status === 'active' && (
                            <button 
                              onClick={() => {
                                setSelectedOrderForDelivery(order);
                                setShowDeliveryModal(true);
                              }}
                              className="px-10 py-5 bg-emerald-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-500/10"
                            >
                              Deliver Project
                            </button>
                          )}
                          <button 
                            onClick={() => navigate(`/chat/${order.finder_id}`)}
                            className="px-10 py-5 bg-white/5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/10 transition-all"
                          >
                            Contact Client
                          </button>
                        </div>
                      </div>
                      
                      <div className="mt-12 pt-12 border-t border-white/5">
                        <MilestoneManager 
                          orderId={order.id} 
                          role="seller" 
                          onStatusChange={fetchOrders}
                        />
                      </div>

                      {order.status === 'active' && (
                        <SafetyProtocol 
                          order={order} 
                          user={user} 
                          onUpdate={fetchOrders}
                        />
                      )}

                      {order.requirements && (
                        <div className="mt-10 p-8 bg-black/20 rounded-[32px] border border-white/5">
                          <h4 className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold mb-6">Requirements Provided:</h4>
                          <div className="space-y-4">
                            {Object.entries(JSON.parse(order.requirements)).map(([q, a]: [string, any]) => (
                              <div key={q} className="text-sm border-b border-white/5 pb-4 last:border-0 last:pb-0">
                                <span className="font-medium text-zinc-400 block mb-1">{q}</span> 
                                <span className="text-white font-light italic font-serif">{a}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white/5 rounded-[48px] border border-white/10 p-24 text-center space-y-8 shadow-2xl">
                  <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-700 border border-white/5">
                    <ShoppingBag className="w-12 h-12" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-3xl font-display font-light text-white tracking-tight">No active orders</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">When clients secure your services, their project details will appear here for management.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-10">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl font-display font-light tracking-tighter text-white">Performance Analytics</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>
              <SellerAnalytics sellerId={user.id} />
            </div>
          )}

          {activeTab === 'earnings' && (
            <div className="space-y-10">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl font-display font-light tracking-tighter text-white">Financial Overview</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>
              <EarningsManager user={user} onUpdate={refreshUser} />
            </div>
          )}

          {activeTab === 'wallet' && (
            <div className="space-y-10">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white italic">Amore <span className="text-rose-500">Wallet</span></h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>
              <Wallet userId={user.id} />
            </div>
          )}

          {activeTab === 'verification' && (
            <div className="space-y-12">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl font-display font-light tracking-tighter text-white">Identity Verification</h2>
                <div className="h-px w-24 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="space-y-8">
                  <div className="bg-white/5 p-12 rounded-[48px] border border-white/10 shadow-2xl relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-rose-500/5 to-transparent opacity-50"></div>
                    <div className="relative z-10 space-y-8">
                      <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10">
                        <ShieldCheck className="w-8 h-8 text-rose-500" />
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-3xl font-display font-light text-white tracking-tight">Elite Status Verification</h3>
                        <p className="text-zinc-500 text-sm font-light italic font-serif leading-relaxed">
                          To maintain the integrity of our high-end marketplace, all "Pro" and "Celebrity" tier providers must complete a secure identity verification. This process uses Stripe Identity to securely verify your government-issued ID.
                        </p>
                      </div>

                      <div className="pt-8 border-t border-white/5 space-y-6">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Current Status:</span>
                          <div className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                            verificationStatus === 'verified' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                            verificationStatus === 'requires_input' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                            'bg-white/5 text-zinc-500 border-white/10'
                          }`}>
                            {verificationStatus === 'verified' ? 'Verified' : 
                             verificationStatus === 'requires_input' ? 'Action Required' : 
                             verificationStatus === 'processing' ? 'Processing' : 'Unverified'}
                          </div>
                        </div>

                        {verificationStatus !== 'verified' ? (
                          <button 
                            onClick={handleStartVerification}
                            disabled={verificationLoading}
                            className="w-full py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 flex items-center justify-center gap-3 disabled:opacity-50"
                          >
                            {verificationLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>Start Identity Verification <ArrowRight className="w-4 h-4" /></>
                            )}
                          </button>
                        ) : (
                          <div className="p-6 bg-emerald-500/5 rounded-3xl border border-emerald-500/10 text-center">
                            <p className="text-emerald-500 text-xs font-medium">Your identity is verified. You are eligible for elite talent tiers.</p>
                          </div>
                        )}
                        
                        <button 
                          onClick={checkVerificationStatus}
                          className="w-full py-4 bg-white/5 text-white/50 rounded-2xl text-[8px] font-bold uppercase tracking-[0.3em] hover:bg-white/10 transition-all border border-white/5"
                        >
                          Refresh Status
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  <div className="p-8 md:p-12 bg-zinc-900/50 rounded-[48px] border border-white/5 space-y-8">
                    <h4 className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Safety Protocol</h4>
                    <div className="space-y-6">
                      <div className="p-6 bg-rose-500/5 border border-rose-500/10 rounded-3xl space-y-4">
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-rose-500/20 rounded-lg">
                            <ShieldCheck className="w-5 h-5 text-rose-500" />
                          </div>
                          <span className="text-sm font-bold text-white">Discreet Safe Word</span>
                        </div>
                        <p className="text-xs text-zinc-500 font-light italic font-serif">Set a word that, when messaged to our AI Concierge, triggers an immediate safety check-in.</p>
                        <button 
                          onClick={() => setShowSafetyModal(true)}
                          className="w-full py-3 bg-rose-500/10 text-rose-500 rounded-xl text-[8px] font-bold uppercase tracking-[0.2em] hover:bg-rose-500/20 transition-all border border-rose-500/10"
                        >
                          Configure Safe Word
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-8 md:p-12 bg-zinc-900/50 rounded-[48px] border border-white/5 space-y-8">
                    <h4 className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Verification Benefits</h4>
                    <div className="space-y-6">
                      {[
                        { title: 'Elite Badge', desc: 'Unlock the Pro or Celebrity badge on your profile.', icon: Award },
                        { title: 'Higher Trust', desc: 'Verified providers see a 40% higher conversion rate.', icon: Star },
                        { title: 'Priority Support', desc: 'Direct access to our dedicated VIP support team.', icon: ShieldCheck },
                        { title: 'Exclusive Gigs', desc: 'Access to high-value requests reserved for verified talent.', icon: Gem },
                      ].map((item, i) => (
                        <div key={i} className="flex gap-6 group">
                          <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center border border-white/5 group-hover:border-rose-500/30 transition-colors">
                            <item.icon className="w-5 h-5 text-zinc-500 group-hover:text-rose-500 transition-colors" />
                          </div>
                          <div className="space-y-1">
                            <div className="text-sm font-bold text-white tracking-tight">{item.title}</div>
                            <div className="text-xs text-zinc-500 font-light italic font-serif">{item.desc}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'earnings' && (
            <div className="space-y-12">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div className="flex items-center gap-6">
                  <h2 className="text-4xl font-display font-light tracking-tighter text-white">Earnings Portfolio</h2>
                  <div className="h-px w-24 bg-gradient-to-r from-white/10 to-transparent"></div>
                </div>
                
                <div className="bg-white/5 border border-white/10 rounded-3xl p-4 flex items-center gap-4">
                  <div className={`w-3 h-3 rounded-full ${stripeStatus?.complete ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse`} />
                  <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400">
                    Stripe Connect: {stripeStatus?.complete ? 'Verified' : 'Action Required'}
                  </span>
                  {!stripeStatus?.complete && (
                    <button 
                      onClick={handleStripeConnect}
                      disabled={stripeOnboardingLoading}
                      className="ml-4 px-6 py-2 bg-white text-black rounded-xl text-[8px] font-bold uppercase tracking-[0.2em] hover:bg-zinc-200 transition-all flex items-center gap-2"
                    >
                      {stripeOnboardingLoading ? 'Loading...' : (
                        <>Complete Setup <ExternalLink className="w-3 h-3" /></>
                      )}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white/5 p-12 rounded-[48px] border border-white/10 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-rose-500/10 blur-[100px] group-hover:bg-rose-500/20 transition-all"></div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Available for Withdrawal</div>
                    <CreditCard className="w-5 h-5 text-zinc-700" />
                  </div>
                  <div className="text-7xl font-display font-light text-white tracking-tighter">$0.00</div>
                  <button 
                    disabled={!stripeStatus?.complete && !withdrawalMethods.paypal.enabled && !withdrawalMethods.payoneer.enabled}
                    className="mt-12 w-full py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {(stripeStatus?.complete || withdrawalMethods.paypal.enabled || withdrawalMethods.payoneer.enabled) ? 'Initiate Withdrawal' : 'Setup Withdrawal Method'}
                  </button>
                </div>
                <div className="bg-white/5 p-12 rounded-[48px] border border-white/10 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 blur-[100px] group-hover:bg-indigo-500/20 transition-all"></div>
                  <div className="flex justify-between items-start mb-6">
                    <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Pending Clearance</div>
                    <Clock className="w-5 h-5 text-zinc-700" />
                  </div>
                  <div className="text-7xl font-display font-light text-zinc-600 tracking-tighter">$0.00</div>
                  <div className="mt-12 p-6 bg-white/5 rounded-2xl border border-white/5 text-center">
                    <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Funds clear in 14 days</p>
                  </div>
                </div>
              </div>

              {/* Withdrawal Methods Settings */}
              <div className="bg-zinc-900/40 backdrop-blur-3xl p-12 rounded-[48px] border border-white/10 space-y-8">
                <div className="flex items-center gap-4">
                  <DollarSign className="w-6 h-6 text-rose-500" />
                  <h3 className="text-2xl font-display font-light text-white">Withdrawal Methods</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6 p-8 bg-white/5 rounded-3xl border border-white/5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-500/10 rounded-xl flex items-center justify-center">
                          <span className="text-blue-500 font-bold text-xs">PP</span>
                        </div>
                        <span className="text-sm font-bold text-white">PayPal</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={withdrawalMethods.paypal.enabled}
                        onChange={(e) => setWithdrawalMethods({...withdrawalMethods, paypal: {...withdrawalMethods.paypal, enabled: e.target.checked}})}
                        className="w-5 h-5 rounded border-white/10 bg-white/5 text-rose-500 focus:ring-rose-500"
                      />
                    </div>
                    {withdrawalMethods.paypal.enabled && (
                      <input 
                        type="email"
                        placeholder="PayPal Email Address"
                        value={withdrawalMethods.paypal.email}
                        onChange={(e) => setWithdrawalMethods({...withdrawalMethods, paypal: {...withdrawalMethods.paypal, email: e.target.value}})}
                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-rose-500/50"
                      />
                    )}
                  </div>

                  <div className="space-y-6 p-8 bg-white/5 rounded-3xl border border-white/5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-500/10 rounded-xl flex items-center justify-center">
                          <span className="text-orange-500 font-bold text-xs">PN</span>
                        </div>
                        <span className="text-sm font-bold text-white">Payoneer</span>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={withdrawalMethods.payoneer.enabled}
                        onChange={(e) => setWithdrawalMethods({...withdrawalMethods, payoneer: {...withdrawalMethods.payoneer, enabled: e.target.checked}})}
                        className="w-5 h-5 rounded border-white/10 bg-white/5 text-rose-500 focus:ring-rose-500"
                      />
                    </div>
                    {withdrawalMethods.payoneer.enabled && (
                      <input 
                        type="email"
                        placeholder="Payoneer Email Address"
                        value={withdrawalMethods.payoneer.email}
                        onChange={(e) => setWithdrawalMethods({...withdrawalMethods, payoneer: {...withdrawalMethods.payoneer, email: e.target.value}})}
                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-rose-500/50"
                      />
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button 
                    onClick={handleSaveWithdrawalMethods}
                    disabled={savingWithdrawal}
                    className="px-10 py-4 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 disabled:opacity-50"
                  >
                    {savingWithdrawal ? 'Saving...' : 'Update Methods'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gifts' && (
            <div className="space-y-12">
              <div className="flex items-center gap-6">
                <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white italic">Appreciation <span className="text-amber-500">Gifts</span></h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent"></div>
              </div>

              {tipsLoading ? (
                <div className="flex items-center justify-center py-24">
                  <Loader2 className="w-12 h-12 text-amber-500 animate-spin" />
                </div>
              ) : tips.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {tips.map((tip) => (
                    <motion.div 
                      key={tip.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="relative bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-10 overflow-hidden shadow-2xl group"
                    >
                      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="space-y-8">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500">
                              <Gem className="w-7 h-7" />
                            </div>
                            <div>
                              <div className="text-3xl font-display font-light text-white tracking-tight">${tip.amount}</div>
                              <div className="text-[10px] text-zinc-500 uppercase tracking-[0.3em] font-bold">Gift Received</div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] text-zinc-500 uppercase tracking-[0.3em] font-bold mb-1">Date</div>
                            <div className="text-xs text-white font-medium">{new Date(tip.created_at).toLocaleDateString()}</div>
                          </div>
                        </div>

                        {tip.message && (
                          <div className="p-6 bg-white/5 rounded-3xl border border-white/5 italic text-zinc-400 text-sm font-light font-serif leading-relaxed">
                            "{tip.message}"
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-6 border-t border-white/5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/10 overflow-hidden">
                              {tip.sender_avatar ? (
                                <img src={tip.sender_avatar} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                                  <User className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                            <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">From {tip.sender_name || 'Anonymous Finder'}</span>
                          </div>
                          <button 
                            onClick={() => navigate(`/chat/${tip.sender_id}`)}
                            className="text-[10px] text-amber-500 uppercase tracking-widest font-bold hover:text-amber-400 transition-colors"
                          >
                            Send Thanks
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="bg-white/5 rounded-[48px] border border-white/10 p-24 text-center space-y-8 shadow-2xl">
                  <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-700 border border-white/5">
                    <Gem className="w-12 h-12" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-3xl font-display font-light text-white tracking-tight">No gifts yet</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-xs mx-auto">Direct appreciation gifts from your admirers will appear here.</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'availability' && (
            <div className="space-y-12">
              <div className="flex items-center gap-8">
                <h2 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">Schedule</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent"></div>
              </div>
              <BookingCalendar 
                sellerId={user.id} 
                mode="seller" 
              />
            </div>
          )}

          {activeTab === 'notifications' && (
            <SystemNotifications userId={user.id} />
          )}
        </div>
      <AnimatePresence>
        {showSafetyModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSafetyModal(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-[48px] p-12 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 blur-[100px] -z-10"></div>
              
              <div className="flex items-center gap-4 mb-8">
                <div className="p-3 bg-rose-500 text-white rounded-2xl">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-3xl font-display font-light tracking-tighter text-white">Safety Protocol</h2>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold">Discreet Protection</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Your Safe Word</label>
                  <input 
                    type="text"
                    value={safeWord}
                    onChange={(e) => setSafeWord(e.target.value)}
                    placeholder="e.g. Red Rose"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all"
                  />
                </div>
                <p className="text-[10px] text-zinc-500 italic font-serif leading-relaxed">
                  If you ever feel uncomfortable during a meeting, message this word to the Concierge. We will immediately call your phone or trigger a discreet check-in.
                </p>
              </div>

              <div className="flex gap-4 mt-8">
                <button 
                  onClick={() => setShowSafetyModal(false)}
                  className="flex-1 py-4 bg-white/5 text-white rounded-2xl font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSaveSafeWord}
                  disabled={isSavingSafeWord || !safeWord}
                  className="flex-1 py-4 bg-rose-500 text-white rounded-2xl font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-rose-600 transition-all disabled:opacity-50"
                >
                  {isSavingSafeWord ? 'Saving...' : 'Save Word'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showOptimizerModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOptimizerModal(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[48px] p-12 md:p-16 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 blur-[100px] -z-10"></div>
              
              <div className="flex items-center gap-4 mb-12">
                <div className="p-3 bg-rose-500 text-white rounded-2xl">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-4xl font-display font-light tracking-tighter text-white">Profile Aura Analysis</h2>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold">AI-Powered Branding Suggestions</p>
                </div>
              </div>

              <div className="space-y-8">
                {optimizationResults.map((res, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="p-8 bg-white/5 border border-white/10 rounded-3xl space-y-3"
                  >
                    <h3 className="text-rose-500 font-display text-xl italic">{res.title}</h3>
                    <p className="text-zinc-400 text-sm font-light leading-relaxed font-serif italic">"{res.advice}"</p>
                  </motion.div>
                ))}
              </div>

              <button 
                onClick={() => setShowOptimizerModal(false)}
                className="w-full mt-12 py-6 bg-white text-black rounded-2xl font-bold uppercase tracking-[0.3em] text-xs hover:bg-zinc-200 transition-all"
              >
                Refine My Aura
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showProposalModal && selectedRequestForProposal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProposalModal(false)}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-3xl bg-zinc-900 rounded-[48px] p-12 md:p-16 shadow-2xl overflow-hidden border border-white/10"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 blur-[100px] -z-10"></div>
              
              <div className="flex justify-between items-start mb-12">
                <div>
                  <h2 className="text-4xl font-display font-light tracking-tighter text-white">Send Proposal</h2>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-2">To: {selectedRequestForProposal.title}</p>
                </div>
                <button onClick={() => setShowProposalModal(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors border border-white/5 text-zinc-400">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmitProposal} className="space-y-8">
                {moderationError && (
                  <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-rose-500 uppercase tracking-wider">Content Flagged</p>
                      <p className="text-sm text-zinc-400 font-light">{moderationError}</p>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex justify-between items-center ml-2">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Cover Letter</label>
                    <button 
                      type="button"
                      onClick={handleDraftProposal}
                      disabled={draftingProposal}
                      className="flex items-center gap-2 text-[8px] font-bold uppercase tracking-[0.2em] text-rose-500 hover:text-rose-400 transition-colors disabled:opacity-50"
                    >
                      {draftingProposal ? (
                        <div className="w-3 h-3 border border-rose-500/20 border-t-rose-500 rounded-full animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      AI Draft Assistant
                    </button>
                  </div>
                  <textarea 
                    required
                    value={proposalData.coverLetter}
                    onChange={(e) => setProposalData({...proposalData, coverLetter: e.target.value})}
                    rows={6} 
                    className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none text-white placeholder:text-zinc-700" 
                    placeholder="Introduce yourself and explain why you're the perfect match..." 
                  />
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Your Bid ($)</label>
                    <input 
                      required
                      type="number" 
                      value={proposalData.bidAmount}
                      onChange={(e) => setProposalData({...proposalData, bidAmount: e.target.value})}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700" 
                      placeholder={selectedRequestForProposal.budget} 
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Delivery Time (Days)</label>
                    <input 
                      required
                      type="number" 
                      value={proposalData.deliveryDays}
                      onChange={(e) => setProposalData({...proposalData, deliveryDays: e.target.value})}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700" 
                      placeholder="3" 
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={() => setShowProposalModal(false)}
                    className="flex-1 px-10 py-5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/5 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={gigLoading}
                    className="flex-[2] px-10 py-5 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 disabled:opacity-50"
                  >
                    {gigLoading ? 'Sending...' : 'Submit Proposal'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {showGigModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowGigModal(false);
                setGigStep(1);
              }}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 rounded-[48px] p-12 md:p-16 shadow-2xl overflow-hidden border border-white/10 max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 blur-[100px] -z-10"></div>
              
              <div className="flex justify-between items-center mb-12">
                <div>
                  <h2 className="text-4xl font-display font-light tracking-tighter text-white">Create Service</h2>
                  <p className="text-zinc-400 text-[10px] uppercase tracking-widest font-bold mt-2">Step {gigStep} of 6</p>
                </div>
                <button onClick={() => setShowGigModal(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors border border-white/5 text-zinc-400">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              {moderationError && (
                <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-start gap-3 mb-8">
                  <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-rose-500 uppercase tracking-wider">Content Flagged</p>
                    <p className="text-sm text-zinc-400 font-light">{moderationError}</p>
                  </div>
                </div>
              )}

              {/* Step 1: Overview */}
              {gigStep === 1 && (
                <div className="space-y-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Gig Title</label>
                    <input 
                      required
                      value={newGig.title}
                      onChange={(e) => setNewGig({...newGig, title: e.target.value})}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all placeholder:text-zinc-700" 
                      placeholder="I will be your professional dinner companion..." 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Category</label>
                      <select 
                        value={newGig.category}
                        onChange={(e) => setNewGig({...newGig, category: e.target.value})}
                        className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all appearance-none"
                      >
                        <option className="bg-zinc-900">Events</option>
                        <option className="bg-zinc-900">Companionship</option>
                        <option className="bg-zinc-900">Relationship</option>
                        <option className="bg-zinc-900">FWB</option>
                        <option className="bg-zinc-900">Linkup</option>
                        <option className="bg-zinc-900">Travel</option>
                        <option className="bg-zinc-900">Virtual</option>
                        <option className="bg-zinc-900">Dinner Date</option>
                        <option className="bg-zinc-900">Wedding Plus One</option>
                      </select>
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Expertise Level</label>
                      <select 
                        value={newGig.expertise}
                        onChange={(e) => setNewGig({...newGig, expertise: e.target.value})}
                        className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all appearance-none"
                      >
                        <option value="" className="bg-zinc-900">Select Level</option>
                        <option className="bg-zinc-900">Beginner</option>
                        <option className="bg-zinc-900">Intermediate</option>
                        <option className="bg-zinc-900">Professional</option>
                        <option className="bg-zinc-900">Elite</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Skills (Comma separated)</label>
                    <input 
                      value={newGig.skills}
                      onChange={(e) => setNewGig({...newGig, skills: e.target.value})}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all placeholder:text-zinc-700" 
                      placeholder="e.g. Conversation, Etiquette, Dancing" 
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Search Tags (Max 5)</label>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {newGig.tags.map((tag, i) => (
                        <span key={i} className="px-4 py-1.5 bg-rose-500/10 text-rose-500 text-[10px] font-bold uppercase tracking-widest rounded-full flex items-center gap-2 border border-rose-500/20">
                          {tag} <button onClick={() => setNewGig({...newGig, tags: newGig.tags.filter((_, idx) => idx !== i)})}><XCircle className="w-3 h-3" /></button>
                        </span>
                      ))}
                    </div>
                    <input 
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newGig.tags.length < 5) {
                          const val = (e.target as HTMLInputElement).value.trim();
                          if (val && !newGig.tags.includes(val)) {
                            setNewGig({...newGig, tags: [...newGig.tags, val]});
                            (e.target as HTMLInputElement).value = '';
                          }
                        }
                      }}
                      className="w-full px-8 py-5 bg-white/5 rounded-2xl border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all placeholder:text-zinc-700" 
                      placeholder="Press Enter to add tags..." 
                    />
                  </div>
                </div>
              )}

              {/* Step 2: Pricing */}
              {gigStep === 2 && (
                <div className="space-y-10">
                  <div className="flex gap-4 p-2 bg-white/5 rounded-2xl border border-white/10">
                    <button 
                      onClick={() => setNewGig({...newGig, pricingType: 'one-tier'})}
                      className={`flex-1 py-4 rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all ${newGig.pricingType === 'one-tier' ? 'bg-white text-black shadow-xl' : 'text-zinc-500'}`}
                    >
                      One Tier
                    </button>
                    <button 
                      onClick={() => setNewGig({...newGig, pricingType: 'three-tier'})}
                      className={`flex-1 py-4 rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all ${newGig.pricingType === 'three-tier' ? 'bg-white text-black shadow-xl' : 'text-zinc-500'}`}
                    >
                      Three Tiers
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {(newGig.pricingType === 'three-tier' ? ['basic', 'standard', 'premium'] : ['basic']).map((tier: any) => (
                      <div key={tier} className="space-y-6 p-8 bg-white/5 rounded-[32px] border border-white/10">
                        <h4 className="text-[10px] uppercase tracking-[0.3em] font-bold text-rose-500">{tier}</h4>
                        <div className="space-y-3">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Price ($)</label>
                          <input 
                            type="number"
                            value={newGig.pricing[tier as keyof typeof newGig.pricing].price}
                            onChange={(e) => setNewGig({
                              ...newGig, 
                              pricing: {
                                ...newGig.pricing,
                                [tier]: { ...newGig.pricing[tier as keyof typeof newGig.pricing], price: e.target.value }
                              }
                            })}
                            className="w-full px-5 py-4 bg-zinc-900 rounded-xl border border-white/10 text-white text-sm"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Delivery (Days)</label>
                          <input 
                            type="number"
                            value={newGig.pricing[tier as keyof typeof newGig.pricing].delivery}
                            onChange={(e) => setNewGig({
                              ...newGig, 
                              pricing: {
                                ...newGig.pricing,
                                [tier]: { ...newGig.pricing[tier as keyof typeof newGig.pricing], delivery: e.target.value }
                              }
                            })}
                            className="w-full px-5 py-4 bg-zinc-900 rounded-xl border border-white/10 text-white text-sm"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Short Description</label>
                          <textarea 
                            value={newGig.pricing[tier as keyof typeof newGig.pricing].description}
                            onChange={(e) => setNewGig({
                              ...newGig, 
                              pricing: {
                                ...newGig.pricing,
                                [tier]: { ...newGig.pricing[tier as keyof typeof newGig.pricing], description: e.target.value }
                              }
                            })}
                            className="w-full px-5 py-4 bg-zinc-900 rounded-xl border border-white/10 text-white text-sm resize-none"
                            rows={4}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Description */}
              {gigStep === 3 && (
                <div className="space-y-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Detailed Gig Description</label>
                    <textarea 
                      required
                      value={newGig.description}
                      onChange={(e) => setNewGig({...newGig, description: e.target.value})}
                      rows={12} 
                      className="w-full px-8 py-6 bg-white/5 rounded-[32px] border border-white/10 text-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none placeholder:text-zinc-700 font-serif italic font-light leading-relaxed" 
                      placeholder="Explain what you offer in detail. Be professional and clear about your boundaries and expectations..." 
                    />
                  </div>
                </div>
              )}

              {/* Step 4: Media */}
              {gigStep === 4 && (
                <div className="space-y-10">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="space-y-6 p-8 bg-white/5 rounded-[40px] border border-white/10 group">
                        <div className="aspect-video bg-zinc-900 rounded-3xl border border-white/5 flex items-center justify-center overflow-hidden relative">
                          {newGig.media[i]?.url ? (
                            newGig.media[i].type === 'photo' ? (
                              <img src={newGig.media[i].url} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                            ) : (
                              <Video className="w-10 h-10 text-rose-500" />
                            )
                          ) : (
                            <Plus className="w-8 h-8 text-zinc-800" />
                          )}
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Media URL {i === 0 ? '(Main)' : ''}</label>
                          <input 
                            className="w-full px-6 py-4 bg-zinc-900 rounded-2xl border border-white/10 text-white text-[10px] focus:ring-rose-500/20 transition-all"
                            placeholder="Paste image or video URL..."
                            value={newGig.media[i]?.url || ''}
                            onChange={(e) => {
                              const newMedia = [...newGig.media];
                              newMedia[i] = { url: e.target.value, type: e.target.value.includes('mp4') || e.target.value.includes('youtube') ? 'video' : 'photo' };
                              setNewGig({...newGig, media: newMedia});
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 5: Requirements & FAQ */}
              {gigStep === 5 && (
                <div className="space-y-12">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Requirements for Finders</label>
                      <p className="text-xs text-zinc-500 italic font-serif">Ask questions that finders must answer when they order your gig.</p>
                    </div>
                    <div className="space-y-4">
                      {newGig.requirements.map((req, i) => (
                        <div key={i} className="flex gap-4">
                          <input 
                            value={req}
                            onChange={(e) => {
                              const newReqs = [...newGig.requirements];
                              newReqs[i] = e.target.value;
                              setNewGig({...newGig, requirements: newReqs});
                            }}
                            className="flex-1 px-8 py-5 bg-white/5 rounded-2xl border border-white/10 text-white"
                            placeholder="e.g. What is the occasion?"
                          />
                          <button onClick={() => setNewGig({...newGig, requirements: newGig.requirements.filter((_, idx) => idx !== i)})} className="p-5 text-rose-500 hover:bg-rose-500/10 rounded-2xl transition-all border border-rose-500/10">
                            <Trash2 className="w-6 h-6" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button 
                      onClick={() => setNewGig({...newGig, requirements: [...newGig.requirements, '']})}
                      className="w-full py-6 border-2 border-dashed border-white/10 rounded-[32px] text-zinc-500 text-[10px] font-bold uppercase tracking-[0.3em] hover:border-rose-500 hover:text-rose-500 transition-all"
                    >
                      + Add New Requirement
                    </button>
                  </div>

                  <div className="h-px bg-white/5" />

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Frequently Asked Questions</label>
                      <p className="text-xs text-zinc-500 italic font-serif">Anticipate and answer common questions from potential finders.</p>
                    </div>
                    <div className="space-y-8">
                      {newGig.faqs.map((faq, i) => (
                        <div key={i} className="space-y-4 p-8 bg-white/5 rounded-[40px] border border-white/10 relative group">
                          <button 
                            onClick={() => setNewGig({...newGig, faqs: newGig.faqs.filter((_, idx) => idx !== i)})}
                            className="absolute top-6 right-6 text-zinc-600 hover:text-rose-500 transition-colors"
                          >
                            <XCircle className="w-6 h-6" />
                          </button>
                          <div className="space-y-3">
                            <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 font-bold">Question</label>
                            <input 
                              placeholder="e.g. Do you travel to other cities?"
                              value={faq.question}
                              onChange={(e) => {
                                const newFaqs = [...newGig.faqs];
                                newFaqs[i].question = e.target.value;
                                setNewGig({...newGig, faqs: newFaqs});
                              }}
                              className="w-full px-6 py-4 bg-zinc-900 rounded-xl border border-white/10 text-white text-sm font-bold"
                            />
                          </div>
                          <div className="space-y-3">
                            <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-600 font-bold">Answer</label>
                            <textarea 
                              placeholder="Your answer..."
                              value={faq.answer}
                              onChange={(e) => {
                                const newFaqs = [...newGig.faqs];
                                newFaqs[i].answer = e.target.value;
                                setNewGig({...newGig, faqs: newFaqs});
                              }}
                              className="w-full px-6 py-4 bg-zinc-900 rounded-xl border border-white/10 text-white text-sm resize-none"
                              rows={3}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <button 
                      onClick={() => setNewGig({...newGig, faqs: [...newGig.faqs, { question: '', answer: '' }]})}
                      className="w-full py-4 border-2 border-dashed border-white/10 rounded-2xl text-zinc-400 text-xs font-bold uppercase tracking-widest hover:border-indigo-600 hover:text-indigo-600 transition-all"
                    >
                      + Add FAQ
                    </button>
                  </div>
                </div>
              )}

              {/* Step 6: Publish */}
              {gigStep === 6 && (
                <div className="text-center space-y-8 py-12">
                  <div className="w-24 h-24 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto text-emerald-500 border border-emerald-500/20 mb-8">
                    <CheckCircle className="w-12 h-12" />
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-4xl font-display font-light text-white tracking-tighter">Ready to Publish</h3>
                    <p className="text-zinc-500 text-sm font-light italic font-serif max-w-md mx-auto leading-relaxed">
                      Your gig is ready to be showcased to the world. Review your details one last time before going live.
                    </p>
                  </div>
                  <div className="p-10 bg-white/5 rounded-[48px] border border-white/10 text-left space-y-6 max-w-md mx-auto">
                    <div className="flex justify-between items-center border-b border-white/5 pb-4">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Title</span>
                      <span className="text-white text-xs font-medium truncate max-w-[200px]">{newGig.title}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-white/5 pb-4">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Category</span>
                      <span className="text-white text-xs font-medium">{newGig.category}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Starting Price</span>
                      <span className="text-2xl font-display text-rose-500">${newGig.pricing.basic.price}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-4 mt-16 pt-10 border-t border-white/5">
                {gigStep > 1 && (
                  <button 
                    onClick={prevGigStep}
                    className="px-10 py-5 text-zinc-500 text-[10px] font-bold uppercase tracking-[0.3em] hover:text-white transition-all"
                  >
                    Back
                  </button>
                )}
                <button 
                  onClick={gigStep === 6 ? handleCreateGig : nextGigStep}
                  disabled={gigLoading}
                  className={`flex-1 py-5 rounded-2xl font-bold uppercase tracking-[0.4em] text-[10px] transition-all shadow-xl disabled:opacity-50 ${
                    gigStep === 6 
                      ? 'bg-rose-500 text-white shadow-rose-500/20 hover:bg-rose-600' 
                      : 'bg-white text-black shadow-white/5 hover:bg-zinc-200'
                  }`}
                >
                  {gigStep === 6 ? (gigLoading ? 'Publishing...' : 'Publish Gig') : 'Continue'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeliveryModal && selectedOrderForDelivery && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeliveryModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[48px] p-10 md:p-14 shadow-2xl overflow-hidden"
            >
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-3xl font-display font-light text-white tracking-tighter">Deliver Project</h3>
                  <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-2">Order #{selectedOrderForDelivery.id.slice(0, 8)}</p>
                </div>
                <button onClick={() => setShowDeliveryModal(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors">
                  <XCircle className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-8">
                <div className="bg-white/5 p-8 rounded-3xl border border-white/5">
                  <h4 className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold mb-4">Summary of Delivery</h4>
                  <p className="text-xs text-zinc-500 italic font-serif mb-6">Describe the work completed. Minimum 500 characters required to ensure quality and prevent disputes.</p>
                  <textarea 
                    value={deliveryContent}
                    onChange={(e) => setDeliveryContent(e.target.value)}
                    placeholder="Enter your delivery summary here..."
                    className="w-full h-48 bg-black/20 border border-white/10 rounded-2xl p-6 text-white text-sm font-light italic font-serif focus:outline-none focus:border-rose-500/50 resize-none transition-all"
                  />
                  <div className="flex justify-between mt-4">
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${deliveryContent.length >= 500 ? 'text-emerald-500' : 'text-zinc-600'}`}>
                      {deliveryContent.length} / 500 characters
                    </span>
                    {deliveryContent.length < 500 && (
                      <span className="text-[8px] text-rose-500 uppercase tracking-widest font-bold">Needs more detail</span>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-amber-500/80 bg-amber-500/5 p-6 rounded-2xl border border-amber-500/10">
                    <ShieldCheck className="w-5 h-5 flex-shrink-0" />
                    <p className="text-[10px] font-bold uppercase tracking-[0.1em] leading-relaxed">
                      Funds will be held in escrow and released to you 14 days after the buyer accepts delivery.
                    </p>
                  </div>
                  
                  <button 
                    onClick={handleDeliverOrder}
                    disabled={delivering || deliveryContent.length < 500}
                    className="w-full py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {delivering ? 'Processing Delivery...' : 'Confirm Delivery'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  </div>
  );
}
}
