import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { User, MapPin, Star, MessageSquare, ShieldCheck, Clock, Award, CheckCircle2, Shield, Video, Camera, Edit2, X, TrendingUp, Fingerprint, Landmark, Globe, LayoutGrid, Heart, Gem, DollarSign, Share2, Eye, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SellerRankBadge } from '../components/SellerRankBadge';
import { MediaPortfolio } from '../components/MediaPortfolio';
import { BookingCalendar } from '../components/BookingCalendar';
import { useAuth } from '../App';

interface ProfileProps {
  currentUser: any;
}

export default function Profile({ currentUser }: ProfileProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [gigs, setGigs] = useState<any[]>([]);
  const [media, setMedia] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [sellerStats, setSellerStats] = useState<any>(null);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [newAvatarUrl, setNewAvatarUrl] = useState('');
  const [updatingAvatar, setUpdatingAvatar] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    alias_name: '',
    bio: '',
    location: '',
    hourly_rate: '',
    video_url: '',
    category: '',
    search_tags: '',
    can_travel: false,
    availability: ''
  });
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showGiftModal, setShowGiftModal] = useState(false);
  const [giftAmount, setGiftAmount] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [giftLoading, setGiftLoading] = useState(false);
  const isUserOwner = currentUser?.id === user?.id;
  const showEditTools = isUserOwner && !isPreviewMode;

  useEffect(() => {
    if (user) {
      setEditFormData({
        name: user.name || '',
        alias_name: user.alias_name || '',
        bio: user.bio || '',
        location: user.location || '',
        hourly_rate: user.hourly_rate?.toString() || '',
        video_url: user.video_url || '',
        category: user.category || '',
        search_tags: user.search_tags || '',
        can_travel: !!user.can_travel,
        availability: user.availability || ''
      });
    }
  }, [user]);

  useEffect(() => {
    fetchUser();
    fetchGigs();
    fetchMedia();
    fetchReviews();
    trackView();
    if (id) fetchSellerStats();
  }, [id]);

  const fetchSellerStats = async () => {
    try {
      const res = await fetch(`/api/seller/analytics/${id}`);
      const data = await res.json();
      if (data.error) {
        console.error('Analytics error:', data.error);
        return;
      }
      setSellerStats(data);
    } catch (e) {
      console.error(e);
    }
  };

  const trackView = async () => {
    if (!id || (currentUser && currentUser.id === parseInt(id))) return;
    try {
      await fetch('/api/profile-views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId: id, viewerId: currentUser?.id })
      });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (user && currentUser) {
      checkIfFavorite();
    }
  }, [user, currentUser]);

  const checkIfFavorite = async () => {
    try {
      const res = await fetch(`/api/favorites/${currentUser.id}`);
      const data = await res.json();
      setIsFavorite(data.some((f: any) => f.target_id === user.id));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleFavorite = async () => {
    if (!currentUser) {
      navigate('/auth');
      return;
    }

    try {
      const res = await fetch('/api/favorites', {
        method: isFavorite ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, targetId: user.id })
      });

      if (res.ok) {
        setIsFavorite(!isFavorite);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendGift = async () => {
    if (!currentUser) {
      navigate('/auth');
      return;
    }
    if (!giftAmount || isNaN(parseFloat(giftAmount))) return;

    setGiftLoading(true);
    try {
      const res = await fetch('/api/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser.id,
          receiverId: user.id,
          amount: parseFloat(giftAmount),
          message: giftMessage
        })
      });

      if (res.ok) {
        setShowGiftModal(false);
        setGiftAmount('');
        setGiftMessage('');
        alert('Gift sent successfully!');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGiftLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await fetch(`/api/reviews/${id}`);
      const data = await res.json();
      setReviews(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setReviews([]);
    }
  };

  const fetchUser = async () => {
    try {
      const res = await fetch(`/api/users/${id}`);
      const data = await res.json();
      setUser(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMedia = async () => {
    try {
      const res = await fetch(`/api/user-media/${id}`);
      const data = await res.json();
      setMedia(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setMedia([]);
    }
  };

  const fetchGigs = async () => {
    try {
      const res = await fetch(`/api/gigs?sellerId=${id}`);
      const data = await res.json();
      setGigs(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setGigs([]);
    }
  };

  const handleUpdateAvatar = async () => {
    if (!newAvatarUrl) return;
    setUpdatingAvatar(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar_url: newAvatarUrl })
      });
      if (res.ok) {
        setUser({ ...user, avatar_url: newAvatarUrl });
        setIsEditingAvatar(false);
        if (currentUser && currentUser.id === user.id) {
          refreshUser();
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingAvatar(false);
    }
  };

  const handleUpdateProfile = async () => {
    setUpdatingProfile(true);
    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...editFormData,
          hourly_rate: parseFloat(editFormData.hourly_rate) || 0
        })
      });
      if (res.ok) {
        setUser({ ...user, ...editFormData, hourly_rate: parseFloat(editFormData.hourly_rate) || 0 });
        setIsEditingProfile(false);
        if (currentUser && currentUser.id === user.id) {
          refreshUser();
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingProfile(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <div className="space-y-4 text-center">
        <div className="w-12 h-12 border-2 border-rose-500/20 border-t-rose-500 rounded-full animate-spin mx-auto" />
        <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold">Curating Profile</p>
      </div>
    </div>
  );

  if (!user || user.error) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <div className="text-center space-y-6">
        <h2 className="text-4xl font-display font-light text-white tracking-tighter">Profile Not Found</h2>
        <button onClick={() => navigate('/')} className="px-8 py-4 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em]">Return Home</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-rose-500/30">
      {/* Immersive Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] bg-rose-900/5 blur-[150px] rounded-full opacity-50" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[70%] h-[70%] bg-indigo-900/5 blur-[150px] rounded-full opacity-50" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-[0.03] pointer-events-none"></div>
      </div>

      {/* Hero Section */}
      <div className="relative h-[40vh] md:h-[50vh] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#050505]/50 to-[#050505]"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-rose-500/10 to-indigo-500/10 opacity-30"></div>
        <img 
          src={media[0]?.url || "https://picsum.photos/seed/luxury/1920/1080?blur=10"} 
          alt="" 
          className="w-full h-full object-cover opacity-40 scale-110 blur-sm"
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6 -mt-32 md:-mt-48 pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
          
          {/* Left Column: Identity */}
          <div className="lg:col-span-4 space-y-12">
            <div className="sticky top-32 space-y-12">
              {isUserOwner && (
                <div className="p-6 bg-zinc-900/60 backdrop-blur-3xl rounded-[32px] border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-400">
                      {isPreviewMode ? "Viewing as Buyer (Preview)" : "Editing Mode"}
                    </span>
                    <button
                      onClick={() => setIsPreviewMode(!isPreviewMode)}
                      className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all"
                    >
                      {isPreviewMode ? <EyeOff className="w-4 h-4 text-rose-500 animate-pulse" /> : <Eye className="w-4 h-4 text-emerald-500" />}
                      {isPreviewMode ? "Exit Preview" : "Preview"}
                    </button>
                  </div>
                  <p className="text-[9px] text-zinc-500 font-light leading-relaxed">
                    Toggle preview to view exactly how your profile card look to premium buyers on Amore.
                  </p>
                </div>
              )}
              {/* Profile Card */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative group"
              >
                <div className="absolute -inset-0.5 bg-gradient-to-b from-white/10 to-transparent rounded-[48px] blur-sm opacity-50"></div>
                <div className="relative bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-10 md:p-12 text-center shadow-2xl overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-500 via-indigo-500 to-rose-500 opacity-50"></div>
                  
                  <div className="relative inline-block mb-10">
                    <div className="w-40 h-40 md:w-48 md:h-48 bg-zinc-900 rounded-[56px] p-2 shadow-2xl mx-auto border border-white/10 relative z-10">
                      <div className="w-full h-full bg-zinc-800 rounded-[48px] overflow-hidden relative group/avatar">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-700">
                            <User className="w-20 h-20" />
                          </div>
                        )}
                        {showEditTools && (
                          <button 
                            onClick={() => setIsEditingAvatar(true)}
                            className="absolute inset-0 bg-black/60 opacity-0 group-hover/avatar:opacity-100 transition-opacity flex items-center justify-center gap-2"
                          >
                            <Camera className="w-6 h-6 text-white" />
                            <span className="text-[8px] font-bold uppercase tracking-widest text-white">Update</span>
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-12 h-12 bg-emerald-500 rounded-3xl border-4 border-zinc-900 flex items-center justify-center shadow-2xl z-20">
                      <ShieldCheck className={`w-6 h-6 text-white ${user.kyc_status === 'verified' ? 'opacity-100' : 'opacity-30'}`} />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-4">
                        <h1 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white leading-none">
                          {user.alias_name || user.name}
                        </h1>
                        {showEditTools && (
                          <button 
                            onClick={() => setIsEditingProfile(true)}
                            className="p-2 bg-white/5 hover:bg-white/10 rounded-full transition-all text-zinc-500 hover:text-white"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <p className="text-zinc-500 text-[10px] uppercase tracking-[0.4em] font-bold">@{user.role}</p>
                        {user.category && (
                          <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10 text-[8px] font-bold uppercase tracking-widest text-zinc-400">
                            {user.category}
                          </div>
                        )}
                        {user.rank && <SellerRankBadge rank={user.rank} />}
                        {user.verification_tier === 'pro' && (
                          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border bg-gradient-to-r from-amber-500/20 to-amber-500/5 text-amber-500 border-amber-500/20 text-[9px] font-bold uppercase tracking-wider backdrop-blur-md">
                            <CheckCircle2 className="w-3 h-3 fill-current" />
                            Pro Verified
                          </div>
                        )}
                        {user.verification_tier === 'celebrity' && (
                          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border bg-gradient-to-r from-purple-600/20 to-fuchsia-600/5 text-purple-400 border-purple-500/20 text-[9px] font-bold uppercase tracking-wider backdrop-blur-md">
                            <Award className="w-3 h-3 fill-current" />
                            Celebrity
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-center gap-4 text-zinc-400 text-xs font-light italic font-serif">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3 h-3 text-rose-500" />
                        <span>{user.location || 'Global Presence'}</span>
                      </div>
                      <div className="w-1 h-1 bg-zinc-700 rounded-full" />
                      <div className="flex items-center gap-2">
                        <Globe className="w-3 h-3 text-indigo-500" />
                        <span>{user.can_travel ? 'Can Travel' : 'Local Only'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-12 grid grid-cols-2 gap-6 border-y border-white/5 py-10">
                    <div className="space-y-1">
                      <div className="text-2xl font-display text-white tracking-tighter">${user.hourly_rate || 0}/hr</div>
                      <div className="text-[8px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Investment</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-2xl font-display text-white tracking-tighter truncate px-2" title={user.availability}>{user.availability || 'Available'}</div>
                      <div className="text-[8px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Availability</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-6 py-10 border-b border-white/5">
                    <div className="space-y-1">
                      <div className="text-2xl font-display text-white tracking-tighter">{user.trust_score || 500}</div>
                      <div className="text-[8px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Trust Score</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-2xl font-display text-white tracking-tighter">{user.verification_level || 'Basic'}</div>
                      <div className="text-[8px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Level</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-2xl font-display text-white tracking-tighter">1h</div>
                      <div className="text-[8px] text-zinc-500 uppercase tracking-[0.2em] font-bold">Response</div>
                    </div>
                  </div>

                  <div className="mt-12 space-y-4">
                    {showEditTools && user.role === 'seller' && (
                      <button 
                        onClick={() => navigate('/manage-gigs')}
                        className="w-full py-6 bg-rose-500 text-white rounded-2xl font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-rose-600 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-rose-500/20"
                      >
                        <LayoutGrid className="w-4 h-4" />
                        Manage My Gigs
                      </button>
                    )}
                    {(currentUser?.role === 'finder' || isPreviewMode) && user.role === 'seller' && (
                      <div className="flex gap-4">
                        <button 
                          onClick={() => navigate(`/chat/${user.id}`)}
                          className="flex-1 py-6 bg-white text-black rounded-2xl font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-zinc-200 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-white/5"
                        >
                          <MessageSquare className="w-4 h-4" />
                          Initiate Contact
                        </button>
                        <button 
                          onClick={toggleFavorite}
                          className={`p-6 rounded-2xl border transition-all flex items-center justify-center ${
                            isFavorite 
                              ? 'bg-rose-500 border-rose-500 text-white' 
                              : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    )}
                    {currentUser?.role === 'finder' && user.role === 'seller' && (
                      <button 
                        onClick={() => setShowGiftModal(true)}
                        className="w-full py-6 bg-gradient-to-r from-amber-500 to-amber-600 text-white rounded-2xl font-bold uppercase tracking-[0.3em] text-[10px] hover:from-amber-600 hover:to-amber-700 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-amber-500/20"
                      >
                        <Gem className="w-4 h-4" />
                        Send Appreciation Gift
                      </button>
                    )}
                    <button className="w-full py-6 bg-white/5 border border-white/10 text-white rounded-2xl font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-white/10 transition-all">
                      Request Bespoke Quote
                    </button>
                  </div>
                </div>
              </motion.div>

                {/* Verifications */}
                <div className="bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-10 space-y-8 shadow-2xl">
                  <div className="flex items-center gap-4">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10"></div>
                    <h3 className="font-bold text-[10px] uppercase tracking-[0.4em] text-zinc-500">Credibility</h3>
                    <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10"></div>
                  </div>
                  <div className="space-y-6">
                    {[
                      { label: 'Identity Verified', icon: Fingerprint, active: user.identity_verified, color: 'text-emerald-500' },
                      { label: 'Funds Verified', icon: Landmark, active: user.proof_of_funds_verified, color: 'text-indigo-500' },
                      { label: 'Elite Trust', icon: ShieldCheck, active: user.trust_score >= 800, color: 'text-rose-500' }
                    ].map((v, i) => (
                      <div key={i} className={`flex items-center gap-5 group cursor-default ${v.active ? 'text-white' : 'text-zinc-600'}`}>
                        <div className={`w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5 group-hover:border-white/20 transition-all ${v.active ? v.color : 'text-zinc-700'}`}>
                          <v.icon className="w-5 h-5" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs uppercase tracking-[0.1em] font-medium">{v.label}</span>
                          <span className="text-[8px] uppercase tracking-widest opacity-50">{v.active ? 'Authenticated' : 'Pending'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  {currentUser?.id === user.id && (
                    <button 
                      onClick={() => navigate('/verification')}
                      className="w-full py-4 bg-white/5 border border-white/10 text-white rounded-2xl text-[8px] font-bold uppercase tracking-widest hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                    >
                      <TrendingUp className="w-3 h-3" />
                      Boost Credibility
                    </button>
                  )}
                  {currentUser?.id === user.id && sellerStats && (
                    <div className="pt-8 border-t border-white/5 space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-[10px] uppercase tracking-[0.4em] text-zinc-500">Profile Stats</h3>
                        <TrendingUp className="w-4 h-4 text-rose-500" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                          <div className="text-xl font-display text-white">{sellerStats.profileViews || 0}</div>
                          <div className="text-[8px] text-zinc-500 uppercase tracking-widest font-bold">Profile Views</div>
                        </div>
                        <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                          <div className="text-xl font-display text-white">{sellerStats.orders || 0}</div>
                          <div className="text-[8px] text-zinc-500 uppercase tracking-widest font-bold">Total Orders</div>
                        </div>
                        <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                          <div className="text-xl font-display text-white">${sellerStats.earnings || 0}</div>
                          <div className="text-[8px] text-zinc-500 uppercase tracking-widest font-bold">Earnings</div>
                        </div>
                        <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
                          <div className="text-xl font-display text-white">{sellerStats?.daily?.reduce((acc: any, curr: any) => acc + (curr.views || 0), 0) || 0}</div>
                          <div className="text-[8px] text-zinc-500 uppercase tracking-widest font-bold">Gig Views (7d)</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
            </div>
          </div>

          {/* Right Column: Content */}
          <div className="lg:col-span-8 space-y-24 md:space-y-32">
            
            {/* About Section */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-12"
            >
              <div className="flex items-center gap-8">
                <h2 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">The Vision</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent"></div>
              </div>
              <div className="relative">
                <div className="absolute -left-4 top-0 w-1 h-full bg-gradient-to-b from-rose-500/50 to-transparent"></div>
                <p className="text-zinc-400 leading-relaxed font-light text-2xl md:text-3xl italic font-serif px-8">
                  "{user.bio || "Crafting an extraordinary narrative. This profile is currently being refined to reflect a unique journey and professional excellence."}"
                </p>
              </div>
            </motion.div>

            {/* Media Gallery */}
            <MediaPortfolio userId={user.id} isOwner={currentUser?.id === user.id} />

            {/* Gigs Section */}
            {user.role === 'seller' && (
              <div className="space-y-12">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-8 flex-1">
                    <h2 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">Offerings</h2>
                    <div className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent"></div>
                  </div>
                  <div className="flex flex-col items-end ml-8">
                    <span className="text-white text-2xl font-display tracking-tighter">{gigs.length}</span>
                    <span className="text-zinc-500 text-[8px] uppercase tracking-[0.3em] font-bold">Services</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
                  {gigs.map((gig) => (
                    <motion.div
                      key={gig.id}
                      whileHover={{ y: -15 }}
                      className="bg-zinc-900/40 backdrop-blur-3xl rounded-[56px] border border-white/10 shadow-2xl overflow-hidden group cursor-pointer relative"
                      onClick={() => navigate(`/gig/${gig.id}`)}
                    >
                      <div className="aspect-[16/11] bg-zinc-800 relative overflow-hidden">
                        <img 
                          src={`https://picsum.photos/seed/${gig.id}/800/600`} 
                          alt="" 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2000ms] opacity-40 group-hover:opacity-70"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent"></div>
                        <div className="absolute top-8 right-8 bg-white/10 backdrop-blur-2xl px-5 py-2.5 rounded-full text-[8px] uppercase tracking-[0.3em] font-bold shadow-2xl text-white border border-white/10">
                          {gig.category}
                        </div>
                      </div>
                      <div className="p-10 md:p-12 space-y-8">
                        <h3 className="font-display text-3xl md:text-4xl font-light tracking-tight text-white group-hover:text-rose-500 transition-colors leading-tight">
                          {gig.title}
                        </h3>
                        <div className="flex items-center justify-between pt-8 border-t border-white/5">
                          <div className="flex items-center gap-2 text-white font-bold text-sm">
                            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                            <span className="tracking-tighter">4.9</span>
                          </div>
                          <div className="text-right">
                            <div className="text-[8px] text-zinc-500 uppercase tracking-[0.3em] font-bold mb-1">Investment</div>
                            <div className="text-3xl font-display text-white tracking-tighter">${gig.price}</div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Availability / Booking Calendar */}
            {user.role === 'seller' && (
              <div className="space-y-12">
                <div className="flex items-center gap-8">
                  <h2 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">Availability</h2>
                  <div className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent"></div>
                </div>
                <BookingCalendar 
                  sellerId={user.id} 
                  mode="finder" 
                  currentUserId={currentUser?.id}
                />
              </div>
            )}

            {/* Reviews Section */}
            <div className="space-y-12">
              <div className="flex items-center gap-8">
                <h2 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">Testimonials</h2>
                <div className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent"></div>
              </div>
              <div className="grid grid-cols-1 gap-10 md:gap-12">
                {reviews.length > 0 ? reviews.map((review, i) => (
                  <motion.div 
                    key={review.id} 
                    initial={{ opacity: 0, scale: 0.98 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    className="bg-zinc-900/40 backdrop-blur-3xl rounded-[56px] border border-white/10 shadow-2xl p-10 md:p-14 space-y-10 relative overflow-hidden group"
                  >
                    <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/5 blur-[60px] -z-10"></div>
                    <div className="flex justify-between items-start">
                      <div className="flex gap-6">
                        <div className="w-16 h-16 bg-zinc-800 rounded-3xl border border-white/5 shadow-xl overflow-hidden">
                          {review.reviewer_avatar && <img src={review.reviewer_avatar} alt="" className="w-full h-full object-cover" />}
                        </div>
                        <div className="space-y-1">
                          <div className="font-bold text-xl text-white tracking-tight">{review.reviewer_name}</div>
                          <div className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold">Verified Experience • {new Date(review.created_at).toLocaleDateString()}</div>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        {[...Array(review.rating)].map((_, s) => <Star key={s} className="w-4 h-4 text-amber-400 fill-amber-400" />)}
                      </div>
                    </div>
                    
                    <div className="space-y-8">
                      <p className="text-zinc-400 font-light italic leading-relaxed text-2xl md:text-3xl font-serif">
                        "{review.comment}"
                      </p>

                      {review.video_url && (
                        <div className="relative aspect-video rounded-[32px] overflow-hidden border border-white/10 group/video max-w-2xl">
                          <video 
                            src={review.video_url} 
                            className="w-full h-full object-cover"
                            controls
                          />
                          <div className="absolute top-6 left-6 px-4 py-2 bg-black/60 backdrop-blur-xl rounded-full border border-white/10 flex items-center gap-2">
                            <Video className="w-3 h-3 text-rose-500" />
                            <span className="text-[8px] uppercase tracking-[0.2em] font-bold text-white">Video Testimonial</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )) : (
                  <div className="text-center py-20 bg-white/5 rounded-[48px] border border-white/5 border-dashed">
                    <p className="text-zinc-500 font-serif italic text-xl">"A story waiting to be told. This professional is building their legacy."</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Avatar Edit Modal */}
      <AnimatePresence>
        {isEditingAvatar && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditingAvatar(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-zinc-900 border border-white/10 rounded-[48px] p-12 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-12">
                <h3 className="text-3xl font-display font-light text-white tracking-tighter">Update Avatar</h3>
                <button onClick={() => setIsEditingAvatar(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors">
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-8">
                <div className="space-y-4">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Image URL</label>
                  <input 
                    type="url"
                    placeholder="https://example.com/avatar.jpg"
                    value={newAvatarUrl}
                    onChange={e => setNewAvatarUrl(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                  />
                </div>

                <button 
                  onClick={handleUpdateAvatar}
                  disabled={updatingAvatar || !newAvatarUrl}
                  className="w-full py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all disabled:opacity-50"
                >
                  {updatingAvatar ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Profile Edit Modal */}
      <AnimatePresence>
        {isEditingProfile && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditingProfile(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[48px] p-10 md:p-14 shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar"
            >
              <div className="flex justify-between items-center mb-12">
                <h3 className="text-3xl font-display font-light text-white tracking-tighter">Edit Profile</h3>
                <button onClick={() => setIsEditingProfile(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors">
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Real Name (Private)</label>
                    <input 
                      type="text"
                      value={editFormData.name}
                      onChange={e => setEditFormData({...editFormData, name: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Alias Name (Public)</label>
                    <input 
                      type="text"
                      value={editFormData.alias_name}
                      onChange={e => setEditFormData({...editFormData, alias_name: e.target.value})}
                      placeholder="Your stage name or nickname"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Search Tags (Comma separated)</label>
                  <input 
                    type="text"
                    value={editFormData.search_tags}
                    onChange={e => setEditFormData({...editFormData, search_tags: e.target.value})}
                    placeholder="e.g. Model, Companion, Event Host"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                  />
                </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Location</label>
                    <input 
                      type="text"
                      value={editFormData.location}
                      onChange={e => setEditFormData({...editFormData, location: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Bio</label>
                  <textarea 
                    value={editFormData.bio}
                    onChange={e => setEditFormData({...editFormData, bio: e.target.value})}
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Hourly Rate ($)</label>
                    <input 
                      type="number"
                      value={editFormData.hourly_rate}
                      onChange={e => setEditFormData({...editFormData, hourly_rate: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Video URL</label>
                    <input 
                      type="url"
                      value={editFormData.video_url}
                      onChange={e => setEditFormData({...editFormData, video_url: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Travel Preference</label>
                    <div className="flex gap-4">
                      <button 
                        type="button"
                        onClick={() => setEditFormData({...editFormData, can_travel: true})}
                        className={`flex-1 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest border transition-all ${editFormData.can_travel ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-500 border-white/10 hover:border-white/20'}`}
                      >
                        Can Travel
                      </button>
                      <button 
                        type="button"
                        onClick={() => setEditFormData({...editFormData, can_travel: false})}
                        className={`flex-1 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest border transition-all ${!editFormData.can_travel ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-500 border-white/10 hover:border-white/20'}`}
                      >
                        Local Only
                      </button>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Availability</label>
                    <input 
                      type="text"
                      value={editFormData.availability}
                      onChange={e => setEditFormData({...editFormData, availability: e.target.value})}
                      placeholder="e.g. Weekends, Evenings"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Primary Category</label>
                  <select 
                    value={editFormData.category}
                    onChange={e => setEditFormData({...editFormData, category: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                  >
                    <option value="Relationship">Relationship</option>
                    <option value="FWB">FWB</option>
                    <option value="Linkup">Linkup</option>
                    <option value="Events">Events</option>
                    <option value="Companionship">Companionship</option>
                    <option value="Travel">Travel</option>
                    <option value="Virtual">Virtual</option>
                    <option value="Dinner Date">Dinner Date</option>
                    <option value="Wedding Plus One">Wedding Plus One</option>
                  </select>
                </div>

                <button 
                  onClick={handleUpdateProfile}
                  disabled={updatingProfile}
                  className="w-full py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all disabled:opacity-50 mt-4"
                >
                  {updatingProfile ? 'Updating...' : 'Save Profile'}
                </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGiftModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowGiftModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 border border-white/10 rounded-[48px] p-12 overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-500 to-amber-600" />
              
              <div className="space-y-8">
                <div className="text-center space-y-4">
                  <div className="w-20 h-20 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto text-amber-500">
                    <Gem className="w-10 h-10" />
                  </div>
                  <h2 className="text-4xl font-display font-light tracking-tight text-white italic">Send Appreciation <span className="text-amber-500">Gift</span></h2>
                  <p className="text-zinc-500 text-sm font-light leading-relaxed max-w-xs mx-auto italic font-serif">
                    Show your direct appreciation for {user.name}'s presence and time.
                  </p>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-[0.3em] font-bold text-zinc-500 ml-4">Amount (USD)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-amber-500" />
                      <input 
                        type="number"
                        value={giftAmount}
                        onChange={(e) => setGiftAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-white/5 border border-white/10 rounded-3xl py-6 pl-14 pr-8 text-white text-2xl font-display focus:border-amber-500/50 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-[0.3em] font-bold text-zinc-500 ml-4">Message (Optional)</label>
                    <textarea 
                      value={giftMessage}
                      onChange={(e) => setGiftMessage(e.target.value)}
                      placeholder="Add a personal note..."
                      className="w-full bg-white/5 border border-white/10 rounded-3xl p-8 text-white text-sm font-light focus:border-amber-500/50 outline-none transition-all min-h-[120px] resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-4">
                    {[50, 100, 250, 500].map((amount) => (
                      <button 
                        key={amount}
                        onClick={() => setGiftAmount(amount.toString())}
                        className="py-4 bg-white/5 border border-white/10 rounded-2xl text-xs font-bold text-zinc-400 hover:bg-amber-500/10 hover:border-amber-500/30 hover:text-amber-500 transition-all"
                      >
                        ${amount}
                      </button>
                    ))}
                  </div>

                  <button 
                    onClick={handleSendGift}
                    disabled={giftLoading || !giftAmount}
                    className="w-full py-6 bg-amber-500 text-white rounded-3xl font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-amber-600 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-amber-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {giftLoading ? 'Processing...' : 'Confirm Gift'}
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
