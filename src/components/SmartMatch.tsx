import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Search, Loader2, ArrowRight, Star, ShieldCheck, X } from 'lucide-react';
import { aiService } from '../services/aiService';
import { useNavigate } from 'react-router-dom';

interface SmartMatchProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}

export const SmartMatch: React.FC<SmartMatchProps> = ({ isOpen, onClose, user }) => {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [matches, setMatches] = useState<any[]>([]);
  const navigate = useNavigate();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setMatches([]);

    try {
      // 1. Fetch all gigs (in a real app, we'd use vector search, but here we fetch all for AI analysis)
      const endpoint = user?.subscription_tier === 'black_card' ? '/api/gigs?subscriptionTier=black_card' : '/api/gigs';
      const res = await fetch(endpoint);
      const allGigs = await res.json();

      // 2. Call AI to find matches
      const aiMatches = await aiService.findMatches(query, allGigs, user?.subscription_tier);
      
      // 3. Enrich matches with full gig data
      const enrichedMatches = aiMatches.map((match: any) => {
        const gig = allGigs.find((g: any) => g.id === match.gigId);
        return { ...gig, ...match };
      }).filter((m: any) => m.id); // Filter out any that didn't find a gig

      setMatches(enrichedMatches);
    } catch (error) {
      console.error('Smart Match failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center px-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/95 backdrop-blur-3xl"
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-4xl bg-zinc-950 border border-white/10 rounded-[64px] p-12 md:p-20 shadow-2xl overflow-hidden"
          >
            {/* Atmospheric Background */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-rose-500/10 blur-[120px] -z-10 animate-pulse"></div>
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/10 blur-[120px] -z-10 animate-pulse" style={{ animationDelay: '1s' }}></div>

            <div className="flex justify-between items-start mb-16">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl border ${user?.subscription_tier === 'black_card' ? 'bg-rose-500 text-white border-rose-500' : 'bg-rose-500/20 border-rose-500/20 text-rose-500'}`}>
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h2 className="text-4xl md:text-6xl font-display font-light tracking-tighter text-white">
                    {user?.subscription_tier === 'black_card' ? 'VIP Concierge' : 'Smart Concierge'}
                  </h2>
                </div>
                <p className="text-zinc-500 text-[10px] uppercase tracking-[0.4em] font-bold">
                  {user?.subscription_tier === 'black_card' ? 'Priority Talent Discovery' : 'AI-Powered Talent Discovery'}
                </p>
              </div>
              <button 
                onClick={onClose}
                className="p-4 hover:bg-white/5 rounded-full transition-colors border border-white/5 text-zinc-400"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSearch} className="relative mb-16">
              <input 
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Describe your vision... (e.g., 'I need a cinematic wedding videographer in Tuscany')"
                className="w-full bg-white/5 border border-white/10 rounded-[32px] px-10 py-8 text-xl md:text-2xl text-white placeholder:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all pr-32 font-serif italic"
              />
              <button 
                type="submit"
                disabled={isSearching || !query.trim()}
                className="absolute right-4 top-4 bottom-4 px-8 bg-white text-black rounded-[24px] font-bold uppercase tracking-[0.2em] text-[10px] hover:bg-zinc-200 transition-all disabled:opacity-50 flex items-center gap-3"
              >
                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Match
              </button>
            </form>

            <div className="space-y-8 max-h-[50vh] overflow-y-auto pr-4 custom-scrollbar">
              {isSearching ? (
                <div className="py-20 text-center space-y-6">
                  <div className="relative w-20 h-20 mx-auto">
                    <div className="absolute inset-0 border-2 border-rose-500/20 rounded-full"></div>
                    <div className="absolute inset-0 border-2 border-t-rose-500 rounded-full animate-spin"></div>
                    <Sparkles className="absolute inset-0 m-auto w-8 h-8 text-rose-500 animate-pulse" />
                  </div>
                  <div className="space-y-2">
                    <p className="text-white text-xl font-serif italic">"Scanning our elite network for your perfect match..."</p>
                    <p className="text-zinc-500 text-[8px] uppercase tracking-[0.3em] font-bold">Analyzing expertise, style, and compatibility</p>
                  </div>
                </div>
              ) : matches.length > 0 ? (
                <div className="grid grid-cols-1 gap-8">
                  {matches.map((match, i) => (
                    <motion.div
                      key={match.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      onClick={() => {
                        navigate(`/gig/${match.id}`);
                        onClose();
                      }}
                      className="group relative bg-white/5 border border-white/10 rounded-[40px] p-8 md:p-10 hover:bg-white/10 transition-all cursor-pointer overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 px-8 py-4 bg-rose-500 text-white text-[10px] font-bold uppercase tracking-[0.2em] rounded-bl-[32px] flex items-center gap-2">
                        <Sparkles className="w-3 h-3" />
                        {match.matchScore}% Match
                      </div>

                      <div className="flex flex-col md:flex-row gap-10">
                        <div className="w-full md:w-48 h-48 rounded-[32px] overflow-hidden border border-white/10">
                          <img 
                            src={`https://picsum.photos/seed/${match.id}/400/400`} 
                            alt="" 
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex-1 space-y-6">
                          <div className="space-y-2">
                            <div className="flex items-center gap-3">
                              <h3 className="text-2xl md:text-3xl font-display font-light text-white">{match.title}</h3>
                              <ShieldCheck className="w-5 h-5 text-emerald-500" />
                            </div>
                            <p className="text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold">By {match.seller_name} • {match.category}</p>
                          </div>

                          <div className="bg-rose-500/10 border border-rose-500/20 rounded-2xl p-6">
                            <p className="text-rose-200 text-sm font-serif italic leading-relaxed">
                              "{match.conciergeNote}"
                            </p>
                          </div>

                          <div className="flex items-center justify-between pt-4">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-1 text-amber-400">
                                <Star className="w-4 h-4 fill-current" />
                                <span className="text-sm font-bold">4.9</span>
                              </div>
                              <div className="text-white font-display text-2xl tracking-tighter">${match.price}</div>
                            </div>
                            <div className="flex items-center gap-2 text-rose-500 text-[10px] font-bold uppercase tracking-[0.2em] group-hover:translate-x-2 transition-transform">
                              View Profile <ArrowRight className="w-4 h-4" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : query && !isSearching ? (
                <div className="py-20 text-center bg-white/5 rounded-[40px] border border-white/5 border-dashed">
                  <p className="text-zinc-500 font-serif italic text-xl">"Our concierge couldn't find an exact match for this specific request. Try refining your vision."</p>
                </div>
              ) : (
                <div className="py-20 text-center">
                  <p className="text-zinc-700 text-[10px] uppercase tracking-[0.5em] font-bold">Awaiting Your Vision</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
