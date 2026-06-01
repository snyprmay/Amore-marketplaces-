import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { XCircle, Star, Video, Upload, CheckCircle2, Loader2 } from 'lucide-react';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  onSubmit: (reviewData: { rating: number; comment: string; videoUrl?: string }) => Promise<void>;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({ isOpen, onClose, order, onSubmit }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hoveredRating, setHoveredRating] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    // In a real app, we would upload to S3/Cloudinary
    // For this demo, we'll simulate an upload and use a placeholder video if it's a video file
    setTimeout(() => {
      setVideoUrl('https://www.w3schools.com/html/mov_bbb.mp4'); // Placeholder video
      setIsUploading(false);
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit({ rating, comment, videoUrl });
      onClose();
    } catch (error) {
      console.error('Failed to submit review:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center px-6">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/90 backdrop-blur-2xl"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-2xl bg-zinc-950 border border-white/10 rounded-[56px] p-10 md:p-16 shadow-2xl overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/5 blur-[100px] -z-10"></div>
            
            <div className="flex justify-between items-center mb-12">
              <div>
                <h2 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white">Share Your Story</h2>
                <p className="text-zinc-500 text-[10px] uppercase tracking-[0.3em] font-bold mt-4">Review for {order.seller_name}</p>
              </div>
              <button onClick={onClose} className="p-4 hover:bg-white/5 rounded-full transition-colors border border-white/5 text-zinc-400">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-10">
              {/* Rating */}
              <div className="space-y-4">
                <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Experience Rating</label>
                <div className="flex gap-3 bg-white/5 p-6 rounded-[32px] border border-white/5 w-fit">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseEnter={() => setHoveredRating(s)}
                      onMouseLeave={() => setHoveredRating(0)}
                      onClick={() => setRating(s)}
                      className="transition-transform active:scale-90"
                    >
                      <Star 
                        className={`w-10 h-10 ${
                          (hoveredRating || rating) >= s 
                            ? 'text-amber-400 fill-amber-400' 
                            : 'text-zinc-800'
                        } transition-colors`} 
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment */}
              <div className="space-y-4">
                <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Your Testimonial</label>
                <textarea 
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  className="w-full px-8 py-6 bg-white/5 rounded-[32px] border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none text-white placeholder:text-zinc-700 font-serif italic text-xl"
                  placeholder="Describe your experience with this professional..."
                />
              </div>

              {/* Video Upload */}
              <div className="space-y-4">
                <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold ml-2">Video Review (Optional)</label>
                <div 
                  onClick={() => !videoUrl && fileInputRef.current?.click()}
                  className={`relative group cursor-pointer overflow-hidden rounded-[32px] border-2 border-dashed transition-all ${
                    videoUrl 
                      ? 'border-emerald-500/50 bg-emerald-500/5' 
                      : 'border-white/10 bg-white/5 hover:border-rose-500/30 hover:bg-rose-500/5'
                  }`}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="video/*"
                    onChange={handleVideoUpload}
                  />
                  
                  {isUploading ? (
                    <div className="py-12 flex flex-col items-center gap-4">
                      <Loader2 className="w-8 h-8 text-rose-500 animate-spin" />
                      <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500">Uploading masterpiece...</p>
                    </div>
                  ) : videoUrl ? (
                    <div className="relative aspect-video">
                      <video src={videoUrl} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <CheckCircle2 className="w-12 h-12 text-emerald-500" />
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setVideoUrl(''); }}
                          className="px-6 py-2 bg-white text-black rounded-full text-[8px] font-bold uppercase tracking-[0.2em]"
                        >
                          Remove Video
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-12 flex flex-col items-center gap-4">
                      <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-zinc-600 group-hover:text-rose-500 transition-colors">
                        <Video className="w-8 h-8" />
                      </div>
                      <div className="text-center">
                        <p className="text-white font-medium">Upload Video Testimonial</p>
                        <p className="text-zinc-500 text-[10px] uppercase tracking-[0.1em] font-bold mt-1">MP4, MOV up to 50MB</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-6 pt-6">
                <button 
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-10 py-6 border border-white/10 text-white rounded-[24px] text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="flex-2 px-10 py-6 bg-white text-black rounded-[24px] text-[10px] font-bold uppercase tracking-[0.3em] hover:bg-zinc-200 transition-all shadow-2xl disabled:opacity-50 flex items-center justify-center gap-3"
                >
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  Publish Testimonial
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
