import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, Briefcase, ArrowRight, CheckCircle, 
  User, MapPin, Video, Link as LinkIcon, Star, Shield
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface OnboardingProps {
  onComplete: (user: any) => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<'finder' | 'seller' | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    age: '',
    bio: '',
    location: '',
    state: '',
    country: '',
    hourly_rate: '',
    video_url: '',
    social_links: { instagram: '', twitter: '', linkedin: '' },
    category: 'Events',
    profile_photo: '',
    photos: ['', '', ''],
    videos: ['', ''],
    blurFace: false,
    can_travel: false,
    availability: 'Available',
    media: [] as { url: string, type: 'photo' | 'video', is_blurred?: boolean }[]
  });

  const handleRoleSelect = (selectedRole: 'finder' | 'seller') => {
    setRole(selectedRole);
    setStep(2);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleNext = () => setStep(prev => prev + 1);
  const handleBack = () => setStep(prev => prev - 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, role })
      });
      const user = await res.json();
      
      if (role === 'seller' || role === 'finder') {
        // Update profile with onboarding details
        await fetch(`/api/users/${user.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            ...formData, 
            status: role === 'seller' ? 'pending_verification' : 'active' 
          })
        });

        // Save media
        const allMedia = [
          { url: formData.profile_photo, type: 'photo', is_profile: true, is_blurred: formData.blurFace },
          ...formData.photos.filter(p => p).map(p => ({ url: p, type: 'photo', is_blurred: formData.blurFace })),
          ...formData.videos.filter(v => v).map(v => ({ url: v, type: 'video', is_blurred: formData.blurFace }))
        ];

        if (allMedia.length > 0) {
          await fetch('/api/user-media', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: user.id,
              media: allMedia,
              category: formData.category
            })
          });
        }

        // Fetch updated user data to include new profile info
        const updatedRes = await fetch(`/api/users/${user.id}`);
        const updatedUser = await updatedRes.json();
        onComplete(updatedUser);
      } else {
        onComplete(user);
      }
      
      navigate('/dashboard');
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4 md:px-6 py-12 md:py-24 font-sans text-white relative overflow-hidden">
      {/* Atmospheric Glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-rose-900/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-900/10 blur-[150px] rounded-full" />
      </div>

      <div className="max-w-3xl w-full relative z-10">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center space-y-12"
            >
              <div className="space-y-4">
                <h1 className="text-5xl md:text-8xl font-display font-light tracking-tighter">Welcome to <span className="italic font-serif text-rose-500">Amore.</span></h1>
                <p className="text-zinc-400 text-lg md:text-xl font-light italic font-serif">How would you like to experience the marketplace?</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <button
                  onClick={() => handleRoleSelect('finder')}
                  className="group p-10 md:p-12 bg-white/5 rounded-[60px] border border-white/10 backdrop-blur-xl hover:border-rose-500/50 hover:shadow-2xl hover:shadow-rose-500/10 transition-all text-left space-y-8"
                >
                  <div className="w-16 h-16 bg-rose-500/10 rounded-[24px] flex items-center justify-center text-rose-500 group-hover:scale-110 transition-transform">
                    <Heart className="w-8 h-8" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-3xl font-display font-light italic">Find Love</h3>
                    <p className="text-zinc-500 text-sm leading-relaxed font-light">
                      Scout for companions, post requests, and discover meaningful connections in our curated collection.
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => handleRoleSelect('seller')}
                  className="group p-10 md:p-12 bg-white/5 rounded-[60px] border border-white/10 backdrop-blur-xl hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all text-left space-y-8"
                >
                  <div className="w-16 h-16 bg-indigo-500/10 rounded-[24px] flex items-center justify-center text-indigo-500 group-hover:scale-110 transition-transform">
                    <Briefcase className="w-8 h-8" />
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-3xl font-display font-light italic">Provide Services</h3>
                    <p className="text-zinc-500 text-sm leading-relaxed font-light">
                      Offer your companionship, manage gigs, and build your professional profile as an elite member.
                    </p>
                  </div>
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white/5 p-10 md:p-16 rounded-[60px] border border-white/10 backdrop-blur-xl shadow-2xl"
            >
              <div className="mb-12 space-y-4">
                <h2 className="text-4xl md:text-5xl font-display font-light italic">Basic Information</h2>
                <p className="text-zinc-400 font-light italic font-serif">Let's start with the essentials.</p>
              </div>

              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Full Name</label>
                    <input 
                      required
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Email Address</label>
                    <input 
                      required
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Age</label>
                    <input 
                      required
                      type="number"
                      name="age"
                      value={formData.age}
                      onChange={handleInputChange}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="25"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Country</label>
                    <input 
                      required
                      name="country"
                      value={formData.country}
                      onChange={handleInputChange}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="United States"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">State / Province</label>
                    <input 
                      required
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="California"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">City / Location</label>
                    <div className="relative">
                      <MapPin className="absolute left-8 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                      <input 
                        required
                        name="location"
                        value={formData.location}
                        onChange={handleInputChange}
                        className="w-full pl-16 pr-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                        placeholder="Los Angeles"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    onClick={handleBack}
                    className="px-10 py-5 bg-white/5 text-white rounded-3xl font-bold uppercase tracking-widest text-[10px] hover:bg-white/10 transition-all"
                  >
                    Back
                  </button>
                  <button 
                    onClick={handleNext}
                    disabled={!formData.name || !formData.email || !formData.age || !formData.country || !formData.state || !formData.location}
                    className="flex-1 py-5 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-[10px] hover:scale-[1.02] transition-all disabled:opacity-50"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white/5 p-10 md:p-16 rounded-[60px] border border-white/10 backdrop-blur-xl shadow-2xl"
            >
              <div className="mb-12 space-y-4">
                <h2 className="text-4xl md:text-5xl font-display font-light italic">Media Upload</h2>
                <p className="text-zinc-400 font-light italic font-serif">
                  {role === 'finder' 
                    ? 'Upload your profile photo, 3 photos, and 2 high-quality videos.' 
                    : 'Upload your professional profile photo and at least 3 photos.'}
                </p>
              </div>

              <div className="space-y-10">
                {/* Profile Photo */}
                <div className="space-y-4">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Profile Photo URL</label>
                  <div className="flex items-center gap-6">
                    <div className="w-24 h-24 rounded-3xl bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                      {formData.profile_photo ? (
                        <img src={formData.profile_photo} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-8 h-8 text-zinc-700" />
                      )}
                    </div>
                    <input 
                      required
                      className="flex-1 px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="https://images.unsplash.com/..."
                      value={formData.profile_photo}
                      onChange={(e) => setFormData(prev => ({ ...prev, profile_photo: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Photos */}
                <div className="space-y-6">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Additional Photos (Min 3)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {formData.photos.map((url, i) => (
                      <div key={i} className="space-y-3">
                        <div className="aspect-square rounded-2xl bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center">
                          {url ? (
                            <img src={url} alt={`Photo ${i+1}`} className="w-full h-full object-cover" />
                          ) : (
                            <Star className="w-6 h-6 text-zinc-800" />
                          )}
                        </div>
                        <input 
                          className="w-full px-4 py-3 bg-white/5 rounded-xl border border-white/10 text-[10px] focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white"
                          placeholder="Image URL"
                          value={url}
                          onChange={(e) => {
                            const newPhotos = [...formData.photos];
                            newPhotos[i] = e.target.value;
                            setFormData(prev => ({ ...prev, photos: newPhotos }));
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <button 
                    onClick={() => setFormData(prev => ({ ...prev, photos: [...prev.photos, ''] }))}
                    className="text-[10px] uppercase tracking-widest text-rose-500 font-bold hover:underline"
                  >
                    + Add More Photos
                  </button>
                </div>

                {/* Videos */}
                <div className="space-y-6">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">
                    {role === 'finder' ? 'Verification Videos (Min 2)' : 'Introduction Videos (Optional)'}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {formData.videos.map((url, i) => (
                      <div key={i} className="space-y-3">
                        <div className="aspect-video rounded-2xl bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center">
                          {url ? (
                            <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                              <Video className="w-8 h-8 text-rose-500" />
                            </div>
                          ) : (
                            <Video className="w-8 h-8 text-zinc-800" />
                          )}
                        </div>
                        <input 
                          className="w-full px-4 py-3 bg-white/5 rounded-xl border border-white/10 text-[10px] focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white"
                          placeholder="Video URL (MP4, YouTube, etc.)"
                          value={url}
                          onChange={(e) => {
                            const newVideos = [...formData.videos];
                            newVideos[i] = e.target.value;
                            setFormData(prev => ({ ...prev, videos: newVideos }));
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <button 
                    onClick={() => setFormData(prev => ({ ...prev, videos: [...prev.videos, ''] }))}
                    className="text-[10px] uppercase tracking-widest text-rose-500 font-bold hover:underline"
                  >
                    + Add More Videos
                  </button>
                </div>

                {/* Privacy Option for Linkup */}
                {formData.category === 'Linkup' && (
                  <div className="flex items-center gap-4 p-6 bg-rose-500/10 rounded-3xl border border-rose-500/20">
                    <input 
                      type="checkbox" 
                      id="blurFace"
                      checked={formData.blurFace}
                      onChange={(e) => setFormData(prev => ({ ...prev, blurFace: e.target.checked }))}
                      className="w-6 h-6 rounded-lg border-white/10 bg-white/5 text-rose-500 focus:ring-rose-500/20"
                    />
                    <label htmlFor="blurFace" className="text-xs font-bold text-rose-200 uppercase tracking-widest cursor-pointer">
                      Blur my face for privacy (Linkup Category)
                    </label>
                  </div>
                )}

                <div className="flex gap-4 pt-6">
                  <button 
                    onClick={handleBack}
                    className="px-10 py-5 bg-white/5 text-white rounded-3xl font-bold uppercase tracking-widest text-[10px] hover:bg-white/10 transition-all"
                  >
                    Back
                  </button>
                  <button 
                    onClick={role === 'seller' ? handleNext : handleSubmit}
                    disabled={
                      !formData.profile_photo || 
                      formData.photos.filter(p => p).length < 3 ||
                      (role === 'finder' && formData.videos.filter(v => v).length < 2)
                    }
                    className="flex-1 py-5 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-[10px] hover:scale-[1.02] transition-all disabled:opacity-50"
                  >
                    {role === 'seller' ? 'Continue' : 'Complete Profile'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && role === 'seller' && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white/5 p-10 md:p-16 rounded-[60px] border border-white/10 backdrop-blur-xl shadow-2xl"
            >
              <div className="mb-12 space-y-4">
                <h2 className="text-4xl md:text-5xl font-display font-light italic">Professional Details</h2>
                <p className="text-zinc-400 font-light italic font-serif">Define your services and expertise.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-10">
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Primary Category</label>
                  <select 
                    name="category"
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white appearance-none"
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
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Professional Bio</label>
                  <textarea 
                    required
                    name="bio"
                    value={formData.bio}
                    onChange={handleInputChange}
                    rows={4}
                    className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all resize-none text-white placeholder:text-zinc-700"
                    placeholder="Tell us about yourself and the services you offer..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Hourly Rate ($)</label>
                    <input 
                      required
                      type="number"
                      name="hourly_rate"
                      value={formData.hourly_rate}
                      onChange={handleInputChange}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="50"
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Availability</label>
                    <input 
                      required
                      name="availability"
                      value={formData.availability}
                      onChange={handleInputChange}
                      className="w-full px-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                      placeholder="e.g. Weekends, Evenings"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Travel Preference</label>
                    <div className="flex gap-4">
                      <button 
                        type="button"
                        onClick={() => setFormData({...formData, can_travel: true})}
                        className={`flex-1 py-5 rounded-3xl border transition-all text-[10px] font-bold uppercase tracking-widest ${formData.can_travel ? 'bg-white text-black border-white' : 'bg-white/5 text-zinc-500 border-white/10'}`}
                      >
                        Can Travel
                      </button>
                      <button 
                        type="button"
                        onClick={() => setFormData({...formData, can_travel: false})}
                        className={`flex-1 py-5 rounded-3xl border transition-all text-[10px] font-bold uppercase tracking-widest ${!formData.can_travel ? 'bg-white text-black border-white' : 'bg-white/5 text-zinc-500 border-white/10'}`}
                      >
                        Local Only
                      </button>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Video Proof (URL)</label>
                    <div className="relative">
                      <Video className="absolute left-8 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-600" />
                      <input 
                        required
                        name="video_url"
                        value={formData.video_url}
                        onChange={handleInputChange}
                        className="w-full pl-16 pr-8 py-5 bg-white/5 rounded-3xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                        placeholder="Loom or YouTube URL"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-8 bg-rose-500/5 rounded-[40px] border border-rose-500/10 flex items-start gap-6">
                  <Shield className="w-8 h-8 text-rose-500 shrink-0 mt-1" />
                  <div className="text-xs text-zinc-500 leading-relaxed font-light">
                    By submitting this application, you agree to our rigorous vetting process. 
                    Our team will review your profile, video proof, and social links to ensure 
                    authenticity and professionalism. Your privacy is protected by military-grade encryption.
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    onClick={handleBack}
                    className="px-10 py-5 bg-white/5 text-white rounded-3xl font-bold uppercase tracking-widest text-[10px] hover:bg-white/10 transition-all"
                  >
                    Back
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-5 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-[10px] hover:scale-[1.02] transition-all"
                  >
                    Finish Onboarding
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
