import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, MessageSquare, Share2, MapPin, 
  Smile, Image as ImageIcon, Send, Plus,
  Sparkles, TrendingUp, Users, Clock, Trash2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../contexts/SocketContext';
import { useNotification } from '../contexts/NotificationContext';

interface LoungeProps {
  user: any;
}

export default function Lounge({ user }: LoungeProps) {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPostModal, setShowPostModal] = useState(false);
  const [newPost, setNewPost] = useState({
    content: '',
    mood: 'Adventurous',
    location: '',
    mediaUrl: ''
  });
  const [postLoading, setPostLoading] = useState(false);
  const [stats, setStats] = useState({ activeMembers: '1,284 Members', trendingMood: 'Adventurous' });
  const [showReplies, setShowReplies] = useState<number | null>(null);
  const [replies, setReplies] = useState<any[]>([]);
  const [replyContent, setReplyContent] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const { lastLoungeUpdate } = useSocket();
  const { showNotification } = useNotification();

  const moods = ['Adventurous', 'Romantic', 'Professional', 'Chill', 'Excited', 'Mysterious'];

  useEffect(() => {
    fetchPosts();
    fetchStats();
  }, [user]);

  useEffect(() => {
    if (lastLoungeUpdate) {
      const { action, post, postId, likesCount, repliesCount } = lastLoungeUpdate;
      if (action === 'new_post') {
        setPosts(prev => {
          if (prev.find(p => p.id === post.id)) return prev;
          return [post, ...prev];
        });
      } else if (action === 'like') {
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes_count: likesCount } : p));
      } else if (action === 'delete_post') {
        setPosts(prev => prev.filter(p => p.id !== postId));
      } else if (action === 'reply') {
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, replies_count: repliesCount } : p));
        if (showReplies === postId) {
          fetchReplies(postId);
        }
      }
    }
  }, [lastLoungeUpdate, showReplies]);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/lounge/stats');
      const data = await res.json();
      if (data && typeof data.activeMembers === 'number') {
        setStats({
          activeMembers: `${data.activeMembers.toLocaleString()} Members`,
          trendingMood: data.trendingMood || 'Adventurous'
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchReplies = async (postId: number) => {
    try {
      const res = await fetch(`/api/posts/${postId}/replies`);
      const data = await res.json();
      setReplies(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setReplies([]);
    }
  };

  const handleCreateReply = async (postId: number) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (!replyContent.trim()) return;

    setReplyLoading(true);
    try {
      const res = await fetch(`/api/posts/${postId}/replies`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          content: replyContent
        })
      });
      if (res.ok) {
        setReplyContent('');
        fetchReplies(postId);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setReplyLoading(false);
    }
  };

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/posts?userId=${user?.id || 0}`);
      const data = await res.json();
      setPosts(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    setPostLoading(true);
    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          ...newPost
        })
      });
      if (res.ok) {
        setShowPostModal(false);
        setNewPost({ content: '', mood: 'Adventurous', location: '', mediaUrl: '' });
        fetchPosts();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPostLoading(false);
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (!user) return;
    
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      if (res.ok) {
        showNotification('Post deleted', 'success');
      }
    } catch (e) {
      console.error(e);
      showNotification('Failed to delete post', 'error');
    }
  };

  const handleLike = async (postId: number) => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      if (res.ok) {
        const { liked } = await res.json();
        setPosts(posts.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              is_liked: liked ? 1 : 0,
              likes_count: liked ? p.likes_count + 1 : p.likes_count - 1
            };
          }
          return p;
        }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen pt-32 pb-20 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
          <div className="space-y-4">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 text-rose-500"
            >
              <Sparkles className="w-5 h-5" />
              <span className="text-[10px] uppercase tracking-[0.4em] font-bold">Community Feed</span>
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-6xl md:text-8xl font-display font-light italic tracking-tighter"
            >
              Amore <span className="text-rose-500">Lounge</span>
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-zinc-500 text-lg font-serif italic max-w-md"
            >
              Share your moods, find your vibe, and connect with the community.
            </motion.p>
          </div>

          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => user ? setShowPostModal(true) : navigate('/auth')}
            className="px-10 py-5 bg-white text-black rounded-full font-bold text-xs uppercase tracking-[0.2em] flex items-center gap-3 shadow-2xl shadow-white/10"
          >
            <Plus className="w-5 h-5" /> Share a Mood
          </motion.button>
        </div>

        {/* Stats / Trending Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {[
            { icon: TrendingUp, label: 'Trending Mood', value: stats.trendingMood },
            { icon: Users, label: 'Active Now', value: stats.activeMembers },
            { icon: Clock, label: 'Last Update', value: 'Just now' }
          ].map((stat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="bg-white/5 border border-white/10 rounded-3xl p-6 flex items-center gap-4 backdrop-blur-sm"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">{stat.label}</div>
                <div className="text-lg font-display italic text-white">{stat.value}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Feed */}
        <div className="space-y-12">
          {loading ? (
            <div className="py-20 text-center text-zinc-500 italic font-serif">Loading the lounge...</div>
          ) : posts.length > 0 ? (
            posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="group relative bg-white/5 border border-white/10 rounded-[40px] overflow-hidden backdrop-blur-md hover:border-rose-500/30 transition-all"
              >
                <div className="p-8 md:p-12 space-y-8">
                  {/* User Info */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div 
                        onClick={() => navigate(`/profile/${post.user_id}`)}
                        className="w-14 h-14 rounded-2xl bg-zinc-800 overflow-hidden cursor-pointer border border-white/10"
                      >
                        {post.user_avatar ? (
                          <img src={post.user_avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-500">
                            <Users className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xl italic text-white">{post.user_name}</span>
                          <span className="px-2 py-0.5 bg-rose-500/10 text-rose-500 text-[8px] uppercase tracking-widest font-bold rounded-full border border-rose-500/20">
                            {post.user_role}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-zinc-500 text-xs">
                          <MapPin className="w-3 h-3" /> {post.location || 'Somewhere in the world'}
                        </div>
                      </div>
                    </div>
                    <div className="text-[10px] uppercase tracking-widest text-zinc-600 font-bold">
                      {new Date(post.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  {/* Mood Badge */}
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/10 text-[10px] uppercase tracking-widest font-bold text-zinc-400">
                    <Smile className="w-3 h-3 text-rose-500" /> Current Mood: <span className="text-white italic">{post.mood}</span>
                  </div>

                  {/* Content */}
                  <p className="text-2xl md:text-3xl font-serif italic text-zinc-200 leading-relaxed">
                    "{post.content}"
                  </p>

                  {/* Media (if any) */}
                  {post.media_url && (
                    <div className="rounded-[32px] overflow-hidden border border-white/10 aspect-video bg-zinc-900">
                      <img src={post.media_url} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-8 pt-8 border-t border-white/5">
                    <button 
                      onClick={() => handleLike(post.id)}
                      className={`flex items-center gap-2 transition-colors ${post.is_liked ? 'text-rose-500' : 'text-zinc-500 hover:text-white'}`}
                    >
                      <Heart className={`w-6 h-6 ${post.is_liked ? 'fill-current' : ''}`} />
                      <span className="text-sm font-bold">{post.likes_count}</span>
                    </button>
                    <button 
                      onClick={() => {
                        if (showReplies === post.id) {
                          setShowReplies(null);
                        } else {
                          setShowReplies(post.id);
                          fetchReplies(post.id);
                        }
                      }}
                      className={`flex items-center gap-2 transition-colors ${showReplies === post.id ? 'text-white' : 'text-zinc-500 hover:text-white'}`}
                    >
                      <MessageSquare className="w-6 h-6" />
                      <span className="text-sm font-bold">{post.replies_count || 0}</span>
                    </button>
                    <button className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors ml-auto">
                      <Share2 className="w-6 h-6" />
                    </button>
                    {user?.id === post.user_id && (
                      <button 
                        onClick={() => handleDeletePost(post.id)}
                        className="flex items-center gap-2 text-zinc-500 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    )}
                  </div>

                  {/* Replies Section */}
                  <AnimatePresence>
                    {showReplies === post.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-8 space-y-6">
                          {/* Reply Input */}
                          <div className="flex gap-4">
                            <div className="flex-1 relative">
                              <input 
                                value={replyContent}
                                onChange={(e) => setReplyContent(e.target.value)}
                                placeholder="Write a reply..."
                                className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white placeholder:text-zinc-700"
                              />
                            </div>
                            <button 
                              onClick={() => handleCreateReply(post.id)}
                              disabled={replyLoading}
                              className="px-6 bg-rose-500 text-white rounded-2xl font-bold text-[10px] uppercase tracking-widest hover:bg-rose-600 transition-all disabled:opacity-50"
                            >
                              {replyLoading ? '...' : 'Send'}
                            </button>
                          </div>

                          {/* Replies List */}
                          <div className="space-y-4">
                            {replies.map(reply => (
                              <div key={reply.id} className="flex gap-4 p-4 bg-white/[0.02] rounded-2xl border border-white/5">
                                <div className="w-10 h-10 rounded-xl bg-zinc-800 overflow-hidden border border-white/10 shrink-0">
                                  <img src={reply.user_avatar || `https://picsum.photos/seed/${reply.user_id}/100`} alt="" className="w-full h-full object-cover" />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-display text-sm italic text-white">{reply.user_name}</span>
                                    <span className="text-[8px] text-zinc-600 uppercase tracking-widest">{new Date(reply.created_at).toLocaleDateString()}</span>
                                  </div>
                                  <p className="text-zinc-400 text-sm font-serif italic">"{reply.content}"</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="py-32 text-center space-y-6">
              <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-800 border border-white/5">
                <Smile className="w-10 h-10" />
              </div>
              <p className="text-zinc-500 text-xl font-serif italic">The lounge is quiet. Be the first to share a mood.</p>
            </div>
          )}
        </div>
      </div>

      {/* Post Modal */}
      <AnimatePresence>
        {showPostModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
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
              className="relative w-full max-w-2xl bg-zinc-900 rounded-[60px] p-10 md:p-16 shadow-2xl border border-white/10 overflow-hidden"
            >
              <h2 className="text-4xl md:text-5xl font-display font-light mb-10 italic">Share your <span className="text-rose-500">Mood</span></h2>
              
              <form onSubmit={handleCreatePost} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">What's on your mind?</label>
                  <textarea 
                    required
                    value={newPost.content}
                    onChange={(e) => setNewPost({...newPost, content: e.target.value})}
                    rows={4} 
                    className="w-full px-8 py-6 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none text-lg font-serif italic text-white placeholder:text-zinc-700" 
                    placeholder="Feeling adventurous in Paris this weekend..." 
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Current Mood</label>
                    <select 
                      value={newPost.mood}
                      onChange={(e) => setNewPost({...newPost, mood: e.target.value})}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white appearance-none"
                    >
                      {moods.map(m => <option key={m} value={m} className="bg-zinc-900">{m}</option>)}
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Location</label>
                    <div className="relative">
                      <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input 
                        value={newPost.location}
                        onChange={(e) => setNewPost({...newPost, location: e.target.value})}
                        className="w-full pl-14 pr-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white placeholder:text-zinc-700" 
                        placeholder="e.g. Paris, France" 
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Media URL (Optional)</label>
                  <div className="relative">
                    <ImageIcon className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input 
                      value={newPost.mediaUrl}
                      onChange={(e) => setNewPost({...newPost, mediaUrl: e.target.value})}
                      className="w-full pl-14 pr-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white placeholder:text-zinc-700" 
                      placeholder="https://images.unsplash.com/..." 
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={postLoading}
                  className="w-full py-6 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.3em] text-xs hover:bg-rose-600 transition-all shadow-2xl shadow-rose-500/20 disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {postLoading ? 'Sharing...' : <><Send className="w-4 h-4" /> Share Mood</>}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
