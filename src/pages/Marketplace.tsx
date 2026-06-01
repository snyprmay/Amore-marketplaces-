import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, Filter, Heart, Briefcase, Star, MapPin, 
  Clock, DollarSign, MessageSquare, Plus, ArrowRight,
  Shield, CheckCircle, Video, User, Sparkles, Gem, ShieldCheck, CreditCard
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SellerRankBadge } from '../components/SellerRankBadge';
import { aiService } from '../services/aiService';

interface MarketplaceProps {
  user: any;
}

import { SmartImage } from '../components/SmartImage';

import { trackView, getRecentViews, RecentItem } from '../utils/recentViews';

export default function Marketplace({ user }: MarketplaceProps) {
  const navigate = useNavigate();
  const [view, setView] = useState<'gigs' | 'requests' | 'foryou'>('gigs');
  const [items, setItems] = useState<any[]>([]);
  const [personalizedItems, setPersonalizedItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPostModal, setShowPostModal] = useState(false);
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [proposalLoading, setProposalLoading] = useState(false);
  const [proposalData, setProposalData] = useState({
    coverLetter: '',
    bidAmount: ''
  });
  const [postLoading, setPostLoading] = useState(false);
  const [recentViews, setRecentViews] = useState<RecentItem[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [filters, setFilters] = useState({
    category: 'All',
    country: user?.country || '',
    state: user?.state || '',
    city: user?.city || '',
    verifiedOnly: false,
    paymentVerifiedOnly: false,
    minPrice: '',
    maxPrice: '',
    availability: '',
    canTravel: false,
    sortBy: 'newest'
  });
  const [newRequest, setNewRequest] = useState({
    title: '',
    description: '',
    budget: '',
    category: 'Events',
    budgetType: 'fixed'
  });

  const categories = [
    'All', 'Relationship', 'FWB', 'Linkup', 'Events', 'Companionship', 
    'Travel', 'Virtual', 'Dinner Date', 'Wedding Plus One'
  ];

  useEffect(() => {
    if (view === 'foryou') {
      fetchPersonalizedFeed();
    } else {
      fetchItems();
    }
  }, [view, filters]);

  useEffect(() => {
    setRecentViews(getRecentViews());
    if (user) {
      fetchFavorites();
    }
  }, [user]);

  const fetchFavorites = async () => {
    try {
      const res = await fetch(`/api/favorites/${user.id}`);
      const data = await res.json();
      setFavorites(data.map((f: any) => f.target_id));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleFavorite = async (targetId: number) => {
    if (!user) {
      navigate('/auth');
      return;
    }

    const isFavorite = favorites.includes(targetId);
    try {
      const res = await fetch('/api/favorites', {
        method: isFavorite ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, targetId })
      });

      if (res.ok) {
        if (isFavorite) {
          setFavorites(favorites.filter(id => id !== targetId));
        } else {
          setFavorites([...favorites, targetId]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchPersonalizedFeed = async () => {
    if (!user) {
      setView('gigs');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/gigs');
      const allGigs = await res.json();
      const feed = await aiService.getPersonalizedFeed(user, allGigs);
      
      const enriched = feed.map((f: any) => {
        const gig = allGigs.find((g: any) => g.id === f.gigId);
        return gig ? { ...gig, curationNote: f.curationNote } : null;
      }).filter(Boolean);
      
      setPersonalizedItems(enriched);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const endpoint = view === 'gigs' ? '/api/gigs' : '/api/requests';
      const params = new URLSearchParams();
      params.append('viewerAge', (user?.age || 25).toString());
      if (filters.category !== 'All') params.append('category', filters.category);
      if (filters.country) params.append('country', filters.country);
      if (filters.state) params.append('state', filters.state);
      if (filters.city) params.append('city', filters.city);
      if (filters.verifiedOnly) params.append('verifiedOnly', 'true');
      if (filters.paymentVerifiedOnly) params.append('paymentVerifiedOnly', 'true');
      if (filters.minPrice) params.append('minPrice', filters.minPrice);
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
      if (filters.availability) params.append('availability', filters.availability);
      if (filters.canTravel) params.append('canTravel', 'true');
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (user?.subscription_tier) params.append('subscriptionTier', user.subscription_tier);
      
      const res = await fetch(`${endpoint}?${params.toString()}`);
      const data = await res.json();
      setItems(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    setPostLoading(true);
    try {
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
        fetchItems();
        setNewRequest({ title: '', description: '', budget: '', category: 'Events', budgetType: 'fixed' });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPostLoading(false);
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    setProposalLoading(true);
    try {
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId: selectedRequest.id,
          sellerId: user.id,
          coverLetter: proposalData.coverLetter,
          bidAmount: parseFloat(proposalData.bidAmount)
        })
      });
      if (res.ok) {
        setShowProposalModal(false);
        setProposalData({ coverLetter: '', bidAmount: '' });
        alert('Proposal sent successfully!');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setProposalLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 py-8 md:py-12 px-4 md:px-6 font-sans pt-24 md:pt-32 text-white overflow-x-hidden">
      <div className="max-w-7xl mx-auto space-y-8 md:space-y-12 relative z-10">
        {/* Atmospheric Glows */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-rose-900/10 blur-[120px] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-900/10 blur-[120px] rounded-full" />
        </div>

        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 md:gap-8">
          <div className="space-y-3 md:space-y-4">
            <h1 className="text-5xl md:text-8xl font-display font-light tracking-tighter">Marketplace</h1>
            <p className="text-zinc-400 text-sm md:text-xl max-w-xl font-light leading-relaxed italic font-serif">
              Discover professional companionship or find opportunities to offer your unique presence in our curated global collection.
            </p>
          </div>
          
          <div className="flex w-full lg:w-auto bg-white/5 p-1 rounded-2xl border border-white/10 backdrop-blur-xl">
            <button 
              onClick={() => setView('gigs')}
              className={`flex-1 lg:flex-none px-6 md:px-10 py-3 md:py-4 rounded-xl text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] transition-all ${view === 'gigs' ? 'bg-rose-500 text-white shadow-xl shadow-rose-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
            >
              Browse Gigs
            </button>
            <button 
              onClick={() => setView('requests')}
              className={`flex-1 lg:flex-none px-6 md:px-10 py-3 md:py-4 rounded-xl text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] transition-all ${view === 'requests' ? 'bg-rose-500 text-white shadow-xl shadow-rose-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
            >
              View Requests
            </button>
            {user && (
              <button 
                onClick={() => setView('foryou')}
                className={`flex-1 lg:flex-none px-6 md:px-10 py-3 md:py-4 rounded-xl text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 ${view === 'foryou' ? 'bg-rose-500 text-white shadow-xl shadow-rose-500/20' : 'text-zinc-400 hover:text-white hover:bg-white/5'}`}
              >
                <Sparkles className="w-3 h-3" />
                For You
              </button>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-6 md:space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6">
            <div className="lg:col-span-2 relative group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 group-focus-within:text-rose-500 transition-colors" />
              <input 
                placeholder={`Search for ${view === 'gigs' ? 'services' : 'requests'}...`}
                className="w-full pl-16 pr-8 py-5 md:py-6 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm md:text-base text-white placeholder:text-zinc-600"
              />
            </div>
            <div className="lg:col-span-2 flex flex-col sm:flex-row items-stretch gap-2 bg-white/5 rounded-3xl border border-white/10 backdrop-blur-xl p-1.5">
              <div className="flex-1 flex items-center gap-3 px-6 py-4 md:py-0">
                <MapPin className="w-5 h-5 text-zinc-500 shrink-0" />
                <input 
                  placeholder="Country"
                  value={filters.country}
                  onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value }))}
                  className="w-full bg-transparent focus:outline-none text-xs md:text-sm font-medium text-white placeholder:text-zinc-600"
                />
              </div>
              <div className="hidden sm:block w-[1px] h-8 bg-white/10 self-center" />
              <div className="flex-1 flex items-center gap-3 px-6 py-4 md:py-0 border-t sm:border-t-0 border-white/5">
                <MapPin className="w-5 h-5 text-zinc-500 shrink-0" />
                <input 
                  placeholder="State"
                  value={filters.state}
                  onChange={(e) => setFilters(prev => ({ ...prev, state: e.target.value }))}
                  className="w-full bg-transparent focus:outline-none text-xs md:text-sm font-medium text-white placeholder:text-zinc-600"
                />
              </div>
              <div className="hidden sm:block w-[1px] h-8 bg-white/10 self-center" />
              <div className="flex-1 flex items-center gap-3 px-6 py-4 md:py-0 border-t sm:border-t-0 border-white/5">
                <MapPin className="w-5 h-5 text-zinc-500 shrink-0" />
                <input 
                  placeholder="City"
                  value={filters.city}
                  onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
                  className="w-full bg-transparent focus:outline-none text-xs md:text-sm font-medium text-white placeholder:text-zinc-600"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
            <div className="flex bg-white/5 rounded-2xl p-1.5 border border-white/10 backdrop-blur-xl overflow-x-auto no-scrollbar flex-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilters(prev => ({ ...prev, category: cat }))}
                  className={`px-6 md:px-8 py-3 md:py-3.5 rounded-xl text-[9px] md:text-[10px] font-bold uppercase tracking-[0.2em] transition-all whitespace-nowrap ${
                    filters.category === cat 
                      ? 'bg-white text-black shadow-xl' 
                      : 'text-zinc-500 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex items-center gap-2 bg-white/5 rounded-xl border border-white/10 px-4 py-2">
                <DollarSign className="w-3 h-3 text-zinc-500" />
                <input 
                  type="number" 
                  placeholder="Min" 
                  value={filters.minPrice}
                  onChange={(e) => setFilters(prev => ({ ...prev, minPrice: e.target.value }))}
                  className="bg-transparent w-16 text-[10px] font-bold uppercase tracking-widest focus:outline-none text-white placeholder:text-zinc-600"
                />
                <span className="text-zinc-700">-</span>
                <input 
                  type="number" 
                  placeholder="Max" 
                  value={filters.maxPrice}
                  onChange={(e) => setFilters(prev => ({ ...prev, maxPrice: e.target.value }))}
                  className="bg-transparent w-16 text-[10px] font-bold uppercase tracking-widest focus:outline-none text-white placeholder:text-zinc-600"
                />
              </div>

              <select 
                value={filters.sortBy}
                onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 focus:outline-none hover:text-white transition-colors cursor-pointer"
              >
                <option value="newest" className="bg-zinc-900">Newest First</option>
                <option value="price_asc" className="bg-zinc-900">Price: Low to High</option>
                <option value="price_desc" className="bg-zinc-900">Price: High to Low</option>
              </select>

              <select 
                value={filters.availability}
                onChange={(e) => setFilters(prev => ({ ...prev, availability: e.target.value }))}
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 focus:outline-none hover:text-white transition-colors cursor-pointer"
              >
                <option value="" className="bg-zinc-900">Any Availability</option>
                <option value="Full-time" className="bg-zinc-900">Full-time</option>
                <option value="Part-time" className="bg-zinc-900">Part-time</option>
                <option value="Weekends" className="bg-zinc-900">Weekends</option>
                <option value="Evenings" className="bg-zinc-900">Evenings</option>
                <option value="On-call" className="bg-zinc-900">On-call</option>
              </select>

              <button
                onClick={() => setFilters(prev => ({ ...prev, canTravel: !prev.canTravel }))}
                className={`px-6 py-3.5 rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all border flex items-center gap-2 ${
                  filters.canTravel 
                    ? 'bg-rose-500/10 border-rose-500/50 text-rose-500' 
                    : 'bg-white/5 border-white/10 text-zinc-500 hover:text-white'
                }`}
              >
                <MapPin className="w-4 h-4" />
                Open to Travel
              </button>

              {view === 'gigs' ? (
                <button
                  onClick={() => setFilters(prev => ({ ...prev, verifiedOnly: !prev.verifiedOnly }))}
                  className={`px-6 py-3.5 rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all border flex items-center gap-2 ${
                    filters.verifiedOnly 
                      ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-500' 
                      : 'bg-white/5 border-white/10 text-zinc-500 hover:text-white'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  Verified Providers
                </button>
              ) : (
                <button
                  onClick={() => setFilters(prev => ({ ...prev, paymentVerifiedOnly: !prev.paymentVerifiedOnly }))}
                  className={`px-6 py-3.5 rounded-xl text-[10px] font-bold uppercase tracking-[0.2em] transition-all border flex items-center gap-2 ${
                    filters.paymentVerifiedOnly 
                      ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-500' 
                      : 'bg-white/5 border-white/10 text-zinc-500 hover:text-white'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  Payment Verified
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content Grid */}
        <div className="relative z-10">
          <AnimatePresence mode="wait">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} className="h-[450px] bg-white/5 rounded-[48px] animate-pulse border border-white/10" />
                ))}
              </div>
            ) : view === 'foryou' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                {personalizedItems.map((gig, i) => (
                  <motion.div
                    key={gig.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={() => navigate(`/gig/${gig.id}`)}
                    className="group relative bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 overflow-hidden cursor-pointer hover:bg-zinc-900/60 transition-all"
                  >
                    <div className="aspect-[16/10] relative overflow-hidden">
                      <SmartImage 
                        src={`https://picsum.photos/seed/${gig.id}/1200/800`} 
                        alt={gig.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 opacity-60 group-hover:opacity-100"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent"></div>
                      <div className="absolute top-8 left-8 flex items-center gap-3">
                        <div className="px-4 py-2 bg-rose-500 text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-full flex items-center gap-2 shadow-xl shadow-rose-500/20">
                          <Sparkles className="w-3 h-3" />
                          Curated Match
                        </div>
                      </div>
                    </div>
                    <div className="p-10 space-y-6">
                      <div className="bg-rose-500/5 border border-rose-500/10 rounded-3xl p-6">
                        <p className="text-rose-200 text-sm font-serif italic leading-relaxed">
                          "{gig.curationNote}"
                        </p>
                      </div>
                      <div className="flex justify-between items-end">
                        <div className="space-y-2">
                          <h3 className="text-3xl font-display font-light text-white tracking-tight">{gig.title}</h3>
                          <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold">By {gig.seller_name} • {gig.category}</p>
                        </div>
                        <div className="text-3xl font-display text-rose-500 tracking-tighter">${gig.price}</div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : items.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-10">
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => {
                      if (view === 'gigs') {
                        navigate(`/gig/${item.id}`);
                      } else {
                        trackView({
                          id: item.id,
                          type: 'request',
                          title: item.title,
                          budget: item.budget,
                          finder_name: item.finder_name,
                          category: item.category
                        });
                        setRecentViews(getRecentViews());
                        setSelectedRequest(item);
                        setShowProposalModal(true);
                      }
                    }}
                    className="group bg-white/5 rounded-[48px] border border-white/10 hover:border-rose-500/30 transition-all overflow-hidden flex flex-col backdrop-blur-sm cursor-pointer relative"
                  >
                    {view === 'gigs' && (
                      <div className="aspect-[16/10] relative overflow-hidden">
                        <SmartImage 
                          src={`https://picsum.photos/seed/${item.id}/800/600`} 
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 opacity-60 group-hover:opacity-100"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent"></div>
                        <div className="absolute top-6 right-6 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(item.seller_id);
                            }}
                            className={`p-3 backdrop-blur-xl border rounded-2xl transition-all ${
                              favorites.includes(item.seller_id) 
                                ? 'bg-rose-500 border-rose-500 text-white' 
                                : 'bg-black/50 border-white/10 text-white hover:bg-rose-500 hover:border-rose-500'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${favorites.includes(item.seller_id) ? 'fill-current' : ''}`} />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/chat/${item.seller_id}`);
                            }}
                            className="p-3 bg-black/50 backdrop-blur-xl border border-white/10 rounded-2xl text-white hover:bg-emerald-500 hover:border-emerald-500 transition-all"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="p-8 md:p-10 flex-1 space-y-6 md:space-y-8">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/profile/${view === 'gigs' ? item.seller_id : item.finder_id}`);
                            }}
                            className="w-14 h-14 md:w-16 md:h-16 bg-white/5 rounded-[24px] flex items-center justify-center text-zinc-400 hover:ring-2 hover:ring-rose-500/50 transition-all overflow-hidden border border-white/10 shadow-xl"
                          >
                            {item.seller_avatar || item.finder_avatar ? (
                              <SmartImage src={item.seller_avatar || item.finder_avatar} width={64} height={64} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <User className="w-6 h-6 md:w-7 md:h-7" />
                            )}
                          </button>
                          <div>
                            <div className="text-sm md:text-base font-display italic text-white flex items-center gap-2">
                              {item.seller_name || item.finder_name}
                              {view === 'requests' && item.finder_payment_verified && (
                                <div className="group/tip relative">
                                  <CreditCard className="w-3.5 h-3.5 text-indigo-500" />
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1 bg-zinc-900 border border-white/10 rounded-lg text-[8px] uppercase tracking-widest text-white opacity-0 group-hover/tip:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                    Payment Verified
                                  </div>
                                </div>
                              )}
                            </div>
                            <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">
                              {item.state ? `${item.state}, ${item.country}` : item.country || 'Global'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right space-y-2">
                          <div className="text-2xl md:text-3xl font-display text-rose-500">${view === 'gigs' ? item.price : item.budget}</div>
                          {view === 'gigs' && item.rank && <SellerRankBadge rank={item.rank} />}
                          <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">
                            {view === 'gigs' ? 'Fixed Price' : item.budget_type}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h3 className="text-xl md:text-2xl font-display font-light text-white tracking-tight leading-tight group-hover:text-rose-500 transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-zinc-500 text-xs md:text-sm line-clamp-2 font-light leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1.5">
                            <Star className="w-3.5 h-3.5 text-rose-500 fill-current" />
                            <span className="text-[10px] font-bold text-white">4.9</span>
                            <span className="text-[10px] text-zinc-500">(124)</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-zinc-500" />
                            <span className="text-[10px] font-bold text-zinc-400">2d delivery</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                          <span className="text-[8px] uppercase tracking-widest text-emerald-500 font-bold">Online</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-8 md:p-10 bg-white/5 border-t border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2.5 text-xs text-zinc-500 font-medium">
                        <MapPin className="w-4 h-4 text-rose-500" /> {item.location || 'Remote'}
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!user) navigate('/auth');
                          else if (view === 'gigs') {
                            if (user.role === 'finder') navigate(`/chat/${item.seller_id}`);
                            else alert('Only finders can contact sellers.');
                          } else {
                            if (user.role === 'seller') {
                              setSelectedRequest(item);
                              setShowProposalModal(true);
                            } else {
                              alert('Only sellers can submit proposals.');
                            }
                          }
                        }}
                        className="px-8 md:px-10 py-3.5 md:py-4 bg-white text-black rounded-full text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] hover:bg-zinc-200 transition-all flex items-center gap-3 shadow-xl"
                      >
                        {view === 'gigs' ? 'Contact' : 'Submit Proposal'} <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="col-span-full py-32 md:py-48 text-center space-y-6">
                <div className="w-24 h-24 md:w-32 md:h-32 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-800 border border-white/5">
                  <Search className="w-10 h-10 md:w-14 md:h-14" />
                </div>
                <p className="text-zinc-500 text-lg md:text-xl font-light italic font-serif">No {view} found matching your criteria.</p>
              </div>
            )}
          </AnimatePresence>

          {/* Recently Viewed Section */}
          {recentViews.length > 0 && (
            <div className="mt-32 space-y-10">
              <div className="flex items-center justify-between">
                <h2 className="text-3xl md:text-4xl font-display font-light italic tracking-tight">Recently <span className="text-rose-500">Viewed</span></h2>
                <button 
                  onClick={() => {
                    localStorage.removeItem('amore_recently_viewed');
                    setRecentViews([]);
                  }}
                  className="text-[10px] uppercase tracking-widest text-zinc-500 hover:text-rose-500 transition-colors font-bold"
                >
                  Clear History
                </button>
              </div>
              <div className="flex gap-6 overflow-x-auto no-scrollbar pb-8">
                {recentViews.map((item) => (
                  <motion.div
                    key={`${item.type}-${item.id}`}
                    whileHover={{ y: -5 }}
                    onClick={() => item.type === 'gig' ? navigate(`/gig/${item.id}`) : (setSelectedRequest(item), setShowProposalModal(true))}
                    className="min-w-[280px] md:min-w-[320px] bg-white/5 rounded-[32px] border border-white/10 p-6 md:p-8 space-y-4 cursor-pointer hover:border-rose-500/30 transition-all backdrop-blur-sm"
                  >
                    <div className="flex justify-between items-start">
                      <div className="px-3 py-1 bg-white/5 rounded-full text-[8px] uppercase tracking-widest text-zinc-500 border border-white/10 font-bold">
                        {item.type}
                      </div>
                      <div className="text-xl font-display text-rose-500">${item.price || item.budget}</div>
                    </div>
                    <h3 className="text-lg font-display italic text-white line-clamp-1">{item.title}</h3>
                    <div className="flex items-center justify-between pt-4 border-t border-white/5">
                      <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold">{item.category}</span>
                      <span className="text-[10px] text-zinc-600 italic">{new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Floating Action Button for Finders */}
        {user?.role === 'finder' && view === 'requests' && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowPostModal(true)}
            className="fixed bottom-8 right-8 md:bottom-16 md:right-16 px-8 md:px-12 py-5 md:py-6 bg-rose-500 text-white rounded-full shadow-2xl shadow-rose-500/40 flex items-center gap-3 md:gap-4 font-bold text-xs md:text-sm uppercase tracking-[0.3em] z-50"
          >
            <Plus className="w-6 h-6 md:w-7 md:h-7" /> Post Request
          </motion.button>
        )}
      </div>

      {/* Proposal Modal */}
      <AnimatePresence>
        {showProposalModal && selectedRequest && (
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
              className="relative w-full max-w-xl bg-white rounded-[40px] p-12 shadow-2xl overflow-hidden"
            >
              <h2 className="text-3xl font-light mb-2 tracking-tighter">Submit Proposal</h2>
              <p className="text-zinc-500 text-sm mb-8 font-light">For: <span className="font-bold text-zinc-900">{selectedRequest.title}</span></p>
              
              <form onSubmit={handleSubmitProposal} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-zinc-400 font-semibold">Cover Letter</label>
                  <textarea 
                    required
                    value={proposalData.coverLetter}
                    onChange={(e) => setProposalData({...proposalData, coverLetter: e.target.value})}
                    rows={6} 
                    className="w-full px-6 py-4 bg-zinc-50 rounded-2xl border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none" 
                    placeholder="Explain why you are the perfect fit for this request..." 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-widest text-zinc-400 font-semibold">Your Bid ($)</label>
                  <input 
                    required
                    type="number" 
                    value={proposalData.bidAmount}
                    onChange={(e) => setProposalData({...proposalData, bidAmount: e.target.value})}
                    className="w-full px-6 py-4 bg-zinc-50 rounded-2xl border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all" 
                    placeholder={selectedRequest.budget.toString()} 
                  />
                </div>
                <button 
                  type="submit"
                  disabled={proposalLoading}
                  className="w-full py-5 bg-rose-500 text-white rounded-2xl font-semibold hover:bg-rose-600 transition-all shadow-xl shadow-rose-500/20 disabled:opacity-50"
                >
                  {proposalLoading ? 'Sending...' : 'Send Proposal'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Post Request Modal */}
      <AnimatePresence>
        {showPostModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowPostModal(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 rounded-[60px] p-10 md:p-16 shadow-2xl border border-white/10 overflow-hidden max-h-[90vh] overflow-y-auto no-scrollbar"
            >
              <h2 className="text-4xl md:text-5xl font-display font-light mb-10 md:mb-12 italic">Post a <span className="text-rose-500">Request</span></h2>
              <form onSubmit={handlePostRequest} className="space-y-8 md:space-y-10">
                <div className="space-y-3">
                  <label className="text-[10px] md:text-xs uppercase tracking-[0.3em] text-zinc-500 font-bold">Title</label>
                  <input 
                    required
                    value={newRequest.title}
                    onChange={(e) => setNewRequest({...newRequest, title: e.target.value})}
                    className="w-full px-8 py-5 md:py-6 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm md:text-base text-white placeholder:text-zinc-700" 
                    placeholder="e.g. Wedding Date Needed" 
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] md:text-xs uppercase tracking-[0.3em] text-zinc-500 font-bold">Description</label>
                  <textarea 
                    required
                    value={newRequest.description}
                    onChange={(e) => setNewRequest({...newRequest, description: e.target.value})}
                    rows={4} 
                    className="w-full px-8 py-5 md:py-6 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none text-sm md:text-base text-white placeholder:text-zinc-700" 
                    placeholder="Describe what you are looking for..." 
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
                  <div className="space-y-3">
                    <label className="text-[10px] md:text-xs uppercase tracking-[0.3em] text-zinc-500 font-bold">Budget ($)</label>
                    <input 
                      required
                      type="number" 
                      value={newRequest.budget}
                      onChange={(e) => setNewRequest({...newRequest, budget: e.target.value})}
                      className="w-full px-8 py-5 md:py-6 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm md:text-base text-white placeholder:text-zinc-700" 
                      placeholder="150" 
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] md:text-xs uppercase tracking-[0.3em] text-zinc-500 font-bold">Category</label>
                    <div className="relative">
                      <select 
                        value={newRequest.category}
                        onChange={(e) => setNewRequest({...newRequest, category: e.target.value})}
                        className="w-full px-8 py-5 md:py-6 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all appearance-none text-sm md:text-base text-white"
                      >
                        <option className="bg-zinc-900">Events</option>
                        <option className="bg-zinc-900">Companionship</option>
                        <option className="bg-zinc-900">Virtual</option>
                        <option className="bg-zinc-900">Travel</option>
                      </select>
                      <Plus className="absolute right-8 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500 pointer-events-none rotate-45" />
                    </div>
                  </div>
                </div>
                <button 
                  type="submit"
                  disabled={postLoading}
                  className="w-full py-6 md:py-8 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-xs md:text-sm hover:bg-rose-600 transition-all shadow-2xl shadow-rose-500/30 disabled:opacity-50"
                >
                  {postLoading ? 'Publishing...' : 'Publish Request'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
