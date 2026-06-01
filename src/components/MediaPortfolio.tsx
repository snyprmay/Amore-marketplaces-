import React, { useState, useEffect } from 'react';
import { Upload, X, Image as ImageIcon, Video, Shield, Plus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MediaItem {
  id: number;
  url: string;
  type: 'image' | 'video';
  is_blurred: boolean;
  created_at: string;
}

interface MediaPortfolioProps {
  userId: number;
  isOwner: boolean;
}

export function MediaPortfolio({ userId, isOwner }: MediaPortfolioProps) {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newMedia, setNewMedia] = useState({
    url: '',
    type: 'image' as 'image' | 'video',
    is_blurred: false
  });

  useEffect(() => {
    fetchMedia();
  }, [userId]);

  const fetchMedia = async () => {
    try {
      const res = await fetch(`/api/user-media/${userId}`);
      const data = await res.json();
      setMedia(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const res = await fetch('/api/user-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          ...newMedia
        })
      });
      if (res.ok) {
        fetchMedia();
        setShowUploadModal(false);
        setNewMedia({ url: '', type: 'image', is_blurred: false });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (mediaId: number) => {
    if (!confirm('Are you sure you want to remove this from your portfolio?')) return;
    try {
      const res = await fetch(`/api/user-media/${mediaId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setMedia(media.filter(m => m.id !== mediaId));
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-8 flex-1">
          <h2 className="text-5xl md:text-7xl font-display font-light tracking-tighter text-white">Portfolio</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent"></div>
        </div>
        <div className="flex items-center gap-8 ml-8">
          <div className="flex flex-col items-end">
            <span className="text-white text-2xl font-display tracking-tighter">{media.length}</span>
            <span className="text-zinc-500 text-[8px] uppercase tracking-[0.3em] font-bold">Exhibits</span>
          </div>
          {isOwner && (
            <button 
              onClick={() => setShowUploadModal(true)}
              className="w-12 h-12 bg-white text-black rounded-2xl flex items-center justify-center hover:bg-zinc-200 transition-all shadow-xl shadow-white/5"
            >
              <Plus className="w-6 h-6" />
            </button>
          )}
        </div>
      </div>

      {media.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
          {media.map((item, i) => (
            <motion.div 
              key={item.id}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`relative aspect-[4/5] rounded-[48px] overflow-hidden border border-white/10 group shadow-2xl ${i % 3 === 0 ? 'md:col-span-2 md:aspect-[21/9]' : ''}`}
            >
              {item.type === 'video' ? (
                <div className="relative w-full h-full">
                  <video 
                    src={item.url} 
                    className={`w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all duration-1000 ${item.is_blurred ? 'blur-3xl scale-110' : 'group-hover:scale-105'}`}
                    muted
                    loop
                    onMouseOver={e => e.currentTarget.play()}
                    onMouseOut={e => e.currentTarget.pause()}
                  />
                </div>
              ) : (
                <div className="relative w-full h-full">
                  <img 
                    src={item.url} 
                    alt="" 
                    className={`w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all duration-1000 ${item.is_blurred ? 'blur-3xl scale-110' : 'group-hover:scale-105'}`}
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}

              {item.is_blurred && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-md">
                  <div className="px-6 py-3 bg-black/60 rounded-full border border-white/10 flex items-center gap-3">
                    <Shield className="w-4 h-4 text-rose-500" />
                    <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-white">Private Collection</span>
                  </div>
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
              
              <div className="absolute bottom-10 left-10 translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-500 flex items-center gap-4">
                <span className="px-5 py-2.5 bg-white/10 backdrop-blur-xl rounded-full text-[10px] font-bold uppercase tracking-[0.3em] border border-white/10 text-white">
                  {item.type}
                </span>
                {isOwner && (
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }}
                    className="p-2.5 bg-rose-500/20 hover:bg-rose-500 text-rose-500 hover:text-white rounded-full border border-rose-500/20 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="bg-white/5 rounded-[48px] border border-white/5 p-32 text-center shadow-inner">
          <p className="text-zinc-700 uppercase tracking-[0.5em] text-[10px] font-bold">Gallery Empty</p>
          {isOwner && (
            <button 
              onClick={() => setShowUploadModal(true)}
              className="mt-8 px-8 py-4 bg-white/5 border border-white/10 rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] text-white hover:bg-white/10 transition-all"
            >
              Curate Your First Exhibit
            </button>
          )}
        </div>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowUploadModal(false)}
              className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-2xl bg-zinc-900 border border-white/10 rounded-[48px] p-12 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-rose-500 via-indigo-500 to-rose-500"></div>
              
              <div className="flex justify-between items-center mb-12">
                <h3 className="text-4xl font-display font-light text-white tracking-tighter">Add to Portfolio</h3>
                <button onClick={() => setShowUploadModal(false)} className="p-4 hover:bg-white/5 rounded-full transition-colors">
                  <X className="w-6 h-6 text-zinc-500" />
                </button>
              </div>

              <form onSubmit={handleUpload} className="space-y-8">
                <div className="space-y-4">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Media URL</label>
                  <input 
                    required
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={newMedia.url}
                    onChange={e => setNewMedia({...newMedia, url: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-rose-500/50 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Type</label>
                    <div className="flex gap-4">
                      <button 
                        type="button"
                        onClick={() => setNewMedia({...newMedia, type: 'image'})}
                        className={`flex-1 py-4 rounded-2xl border transition-all flex items-center justify-center gap-3 ${newMedia.type === 'image' ? 'bg-white text-black border-white' : 'bg-white/5 text-zinc-500 border-white/10'}`}
                      >
                        <ImageIcon className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Image</span>
                      </button>
                      <button 
                        type="button"
                        onClick={() => setNewMedia({...newMedia, type: 'video'})}
                        className={`flex-1 py-4 rounded-2xl border transition-all flex items-center justify-center gap-3 ${newMedia.type === 'video' ? 'bg-white text-black border-white' : 'bg-white/5 text-zinc-500 border-white/10'}`}
                      >
                        <Video className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Video</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Privacy</label>
                    <button 
                      type="button"
                      onClick={() => setNewMedia({...newMedia, is_blurred: !newMedia.is_blurred})}
                      className={`w-full py-4 rounded-2xl border transition-all flex items-center justify-center gap-3 ${newMedia.is_blurred ? 'bg-rose-500/20 text-rose-500 border-rose-500/50' : 'bg-white/5 text-zinc-500 border-white/10'}`}
                    >
                      <Shield className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">{newMedia.is_blurred ? 'Private (Blurred)' : 'Public'}</span>
                    </button>
                  </div>
                </div>

                <button 
                  disabled={uploading}
                  type="submit"
                  className="w-full py-6 bg-white text-black rounded-2xl text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-2xl shadow-white/5 disabled:opacity-50"
                >
                  {uploading ? 'Archiving...' : 'Add to Collection'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
