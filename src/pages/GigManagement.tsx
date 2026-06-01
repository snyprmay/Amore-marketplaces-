import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, Edit2, Trash2, Share2, BarChart3, 
  Eye, Calendar, MapPin, Globe, CheckCircle2, 
  Clock, AlertCircle, X, Save, ArrowLeft,
  LayoutGrid, List, TrendingUp, Users,
  Facebook, Twitter, Linkedin, Link as LinkIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GigManagementProps {
  currentUser: any;
}

export default function GigManagement({ currentUser }: GigManagementProps) {
  const navigate = useNavigate();
  const [gigs, setGigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'published' | 'drafts'>('published');
  const [isEditing, setIsEditing] = useState(false);
  const [selectedGig, setSelectedGig] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: 'Relationship',
    image_url: '',
    status: 'published'
  });

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    fetchGigs();
    fetchAnalytics();
  }, [currentUser]);

  const fetchGigs = async () => {
    try {
      const res = await fetch(`/api/gigs?sellerId=${currentUser.id}&status=${activeTab}`);
      const data = await res.json();
      setGigs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`/api/seller/analytics/${currentUser.id}`);
      const data = await res.json();
      setAnalytics(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchGigs();
  }, [activeTab]);

  const handleEdit = (gig: any) => {
    setSelectedGig(gig);
    setFormData({
      title: gig.title,
      description: gig.description,
      price: gig.price.toString(),
      category: gig.category,
      image_url: gig.image_url || '',
      status: gig.status
    });
    setIsEditing(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this gig?')) return;
    try {
      const res = await fetch(`/api/gigs/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setGigs(gigs.filter(g => g.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async (e?: React.FormEvent, forceStatus?: 'published' | 'draft') => {
    if (e) e.preventDefault();
    const method = selectedGig ? 'PUT' : 'POST';
    const url = selectedGig ? `/api/gigs/${selectedGig.id}` : '/api/gigs';
    
    const statusToSave = forceStatus || formData.status;

    // Basic validation for published gigs
    if (statusToSave === 'published') {
      if (!formData.title || !formData.description || !formData.price) {
        alert('Please fill in all required fields to publish.');
        return;
      }
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          status: statusToSave,
          sellerId: currentUser.id,
          price: parseFloat(formData.price) || 0
        })
      });
      if (res.ok) {
        setIsEditing(false);
        setSelectedGig(null);
        fetchGigs();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleShare = (gig: any) => {
    const url = `${window.location.origin}/gig/${gig.id}`;
    const text = `Check out my service on Amore: ${gig.title}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'Amore Marketplace',
        text: text,
        url: url,
      });
    } else {
      // Fallback: Copy to clipboard
      navigator.clipboard.writeText(url);
      alert('Link copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-32 pb-20 px-4 md:px-6">
      <div className="max-w-7xl mx-auto space-y-12">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="space-y-4">
            <button 
              onClick={() => navigate(`/profile/${currentUser.id}`)}
              className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-[10px] font-bold uppercase tracking-widest"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Profile
            </button>
            <h1 className="text-5xl md:text-7xl font-display font-light tracking-tighter">Gig Management</h1>
            <p className="text-zinc-500 font-serif italic text-xl">Curate and optimize your professional offerings.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setShowAnalytics(!showAnalytics)}
              className="px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-white/10 transition-all flex items-center gap-3"
            >
              <BarChart3 className="w-4 h-4" /> {showAnalytics ? 'Hide Stats' : 'View Stats'}
            </button>
            <button 
              onClick={() => {
                setSelectedGig(null);
                setFormData({ title: '', description: '', price: '', category: 'Relationship', image_url: '', status: 'published' });
                setIsEditing(true);
              }}
              className="px-8 py-4 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.2em] hover:bg-zinc-200 transition-all flex items-center gap-3"
            >
              <Plus className="w-4 h-4" /> Create New Gig
            </button>
          </div>
        </div>

        {/* Analytics Section */}
        <AnimatePresence>
          {showAnalytics && analytics && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 p-10 md:p-14 grid grid-cols-1 md:grid-cols-3 gap-12">
                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-zinc-500">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Daily Reach</span>
                  </div>
                  <div className="flex items-end gap-4">
                    <div className="text-6xl font-display tracking-tighter">{analytics.daily.reduce((acc: any, curr: any) => acc + curr.views, 0)}</div>
                    <div className="text-zinc-500 text-xs mb-2">Views (Last 7d)</div>
                  </div>
                  <div className="h-24 flex items-end gap-1">
                    {analytics.daily.map((d: any, i: number) => (
                      <div 
                        key={i} 
                        className="flex-1 bg-rose-500/20 rounded-t-lg hover:bg-rose-500/40 transition-all cursor-help"
                        style={{ height: `${(d.views / (Math.max(...analytics.daily.map((x:any)=>x.views)) || 1)) * 100}%` }}
                        title={`${d.date}: ${d.views} views`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-zinc-500">
                    <Calendar className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Weekly Momentum</span>
                  </div>
                  <div className="flex items-end gap-4">
                    <div className="text-6xl font-display tracking-tighter">{analytics.weekly.reduce((acc: any, curr: any) => acc + curr.views, 0)}</div>
                    <div className="text-zinc-500 text-xs mb-2">Views (Last Month)</div>
                  </div>
                  <div className="h-24 flex items-end gap-2">
                    {analytics.weekly.map((w: any, i: number) => (
                      <div 
                        key={i} 
                        className="flex-1 bg-indigo-500/20 rounded-t-lg hover:bg-indigo-500/40 transition-all"
                        style={{ height: `${(w.views / (Math.max(...analytics.weekly.map((x:any)=>x.views)) || 1)) * 100}%` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-zinc-500">
                    <Globe className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Monthly Impact</span>
                  </div>
                  <div className="flex items-end gap-4">
                    <div className="text-6xl font-display tracking-tighter">{analytics.monthly.reduce((acc: any, curr: any) => acc + curr.views, 0)}</div>
                    <div className="text-zinc-500 text-xs mb-2">Views (Yearly)</div>
                  </div>
                  <div className="h-24 flex items-end gap-3">
                    {analytics.monthly.map((m: any, i: number) => (
                      <div 
                        key={i} 
                        className="flex-1 bg-emerald-500/20 rounded-t-lg hover:bg-emerald-500/40 transition-all"
                        style={{ height: `${(m.views / (Math.max(...analytics.monthly.map((x:any)=>x.views)) || 1)) * 100}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs */}
        <div className="flex gap-8 border-b border-white/5">
          <button 
            onClick={() => setActiveTab('published')}
            className={`pb-6 text-[10px] font-bold uppercase tracking-[0.3em] transition-all relative ${activeTab === 'published' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            Published Gigs
            {activeTab === 'published' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 w-full h-0.5 bg-rose-500" />}
          </button>
          <button 
            onClick={() => setActiveTab('drafts')}
            className={`pb-6 text-[10px] font-bold uppercase tracking-[0.3em] transition-all relative ${activeTab === 'drafts' ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            Drafts
            {activeTab === 'drafts' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 w-full h-0.5 bg-rose-500" />}
          </button>
        </div>

        {/* Gig Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="h-[400px] bg-white/5 rounded-[48px] animate-pulse" />
            ))
          ) : gigs.length > 0 ? (
            gigs.map((gig) => (
              <motion.div 
                key={gig.id}
                layout
                className="bg-zinc-900/40 backdrop-blur-3xl rounded-[48px] border border-white/10 overflow-hidden group"
              >
                <div className="aspect-video bg-zinc-800 relative">
                  <img 
                    src={gig.image_url || `https://picsum.photos/seed/${gig.id}/800/600`} 
                    alt="" 
                    className="w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute top-6 right-6 flex gap-2">
                    <button 
                      onClick={() => handleEdit(gig)}
                      className="p-3 bg-black/60 backdrop-blur-xl rounded-2xl border border-white/10 text-white hover:bg-white/10 transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(gig.id)}
                      className="p-3 bg-black/60 backdrop-blur-xl rounded-2xl border border-white/10 text-rose-500 hover:bg-rose-500/10 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="p-8 space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[8px] font-bold uppercase tracking-widest text-rose-500">{gig.category}</span>
                      <span className="text-zinc-500 text-[8px] font-bold uppercase tracking-widest">{new Date(gig.updated_at || gig.created_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="text-2xl font-display tracking-tight text-white">{gig.title}</h3>
                  </div>
                  <div className="flex items-center justify-between pt-6 border-t border-white/5">
                    <div className="text-2xl font-display tracking-tighter text-white">${gig.price}</div>
                    <button 
                      onClick={() => handleShare(gig)}
                      className="flex items-center gap-2 text-[8px] font-bold uppercase tracking-widest text-zinc-400 hover:text-white transition-colors"
                    >
                      <Share2 className="w-3 h-3" /> Share
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full py-32 text-center space-y-6 bg-white/5 rounded-[48px] border border-white/5 border-dashed">
              <div className="w-20 h-20 bg-zinc-900 rounded-full flex items-center justify-center mx-auto text-zinc-700">
                <LayoutGrid className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-display tracking-tight">No Gigs Found</h3>
                <p className="text-zinc-500 font-serif italic">Start your journey by creating your first offering.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit/Create Modal */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditing(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[48px] p-10 md:p-14 shadow-2xl overflow-y-auto max-h-[90vh] no-scrollbar"
            >
              <div className="flex justify-between items-center mb-12">
                <h3 className="text-3xl font-display font-light text-white tracking-tighter">
                  {selectedGig ? 'Refine Offering' : 'New Offering'}
                </h3>
                <button onClick={() => setIsEditing(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors">
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <form onSubmit={(e) => handleSave(e)} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Title</label>
                  <input 
                    type="text"
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    placeholder="e.g. Exclusive Weekend Getaway in Paris"
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Description</label>
                  <textarea 
                    value={formData.description}
                    onChange={e => setFormData({...formData, description: e.target.value})}
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 resize-none"
                    placeholder="Describe the experience you provide..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Investment ($)</label>
                    <input 
                      type="number"
                      value={formData.price}
                      onChange={e => setFormData({...formData, price: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Category</label>
                    <select 
                      value={formData.category}
                      onChange={e => setFormData({...formData, category: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    >
                      <option value="Relationship">Relationship</option>
                      <option value="FWB">FWB</option>
                      <option value="Linkup">Linkup</option>
                      <option value="Events">Events</option>
                      <option value="Companionship">Companionship</option>
                      <option value="Travel">Travel</option>
                      <option value="Virtual">Virtual</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Image URL</label>
                  <input 
                    type="url"
                    value={formData.image_url}
                    onChange={e => setFormData({...formData, image_url: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50"
                    placeholder="https://images.unsplash.com/..."
                  />
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Status</label>
                  <div className="flex gap-4">
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, status: 'published'})}
                      className={`flex-1 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest border transition-all ${formData.status === 'published' ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-500 border-white/10 hover:border-white/20'}`}
                    >
                      Published
                    </button>
                    <button 
                      type="button"
                      onClick={() => setFormData({...formData, status: 'draft'})}
                      className={`flex-1 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest border transition-all ${formData.status === 'draft' ? 'bg-white text-black border-white' : 'bg-transparent text-zinc-500 border-white/10 hover:border-white/20'}`}
                    >
                      Draft
                    </button>
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-4 mt-4">
                  <button 
                    type="button"
                    onClick={() => handleSave(undefined, 'draft')}
                    className="flex-1 py-6 bg-white/5 border border-white/10 text-white rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/10 transition-all flex items-center justify-center gap-3"
                  >
                    <Save className="w-4 h-4" /> Save as Draft
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-white/5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> {selectedGig ? 'Update & Publish' : 'Launch Offering'}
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
