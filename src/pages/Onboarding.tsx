import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, Briefcase, ArrowRight, CheckCircle, 
  User, MapPin, Video, Link as LinkIcon, Star, Shield,
  Upload, Trash, Globe, Lock, Mail
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface OnboardingProps {
  onComplete: (user: any) => void;
}

// MediaUploader handles either direct local device/computer upload or copy pasting URLs
const MediaUploader = ({ 
  label, 
  onUpload, 
  value, 
  type = 'image',
  required = false 
}: { 
  label: string, 
  onUpload: (url: string) => void, 
  value: string, 
  type?: 'image' | 'video',
  required?: boolean,
  key?: any
}) => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const res = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: file.name,
              fileData: reader.result as string
            })
          });
          const data = await res.json();
          if (res.ok) {
            onUpload(data.url);
          } else {
            setError(data.error || 'Upload failed');
          }
        } catch (err: any) {
          setError(err.message || 'Upload failed');
        } finally {
          setUploading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setError('Failed reading file');
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">
          {label} {required && <span className="text-rose-500 font-bold">*</span>}
        </label>
        {value && (
          <button 
            type="button" 
            onClick={() => onUpload('')}
            className="text-[9px] uppercase tracking-widest text-zinc-600 hover:text-rose-500 font-bold flex items-center gap-1"
          >
            Clear
          </button>
        )}
      </div>
      <div className="flex gap-4 items-center">
        <label className="flex flex-col items-center justify-center border border-dashed border-white/10 hover:border-rose-500/30 bg-white/5 rounded-2xl w-24 h-24 cursor-pointer transition-all shrink-0 hover:bg-white/10 relative overflow-hidden group">
          {value ? (
            type === 'image' ? (
              <img src={value} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center w-full h-full bg-zinc-900">
                <Video className="w-6 h-6 text-rose-500" />
                <span className="text-[8px] text-rose-300 mt-1 uppercase font-bold tracking-widest">Added</span>
              </div>
            )
          ) : uploading ? (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="animate-pulse text-[8px] uppercase tracking-widest font-bold text-rose-400">Sending...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1 text-zinc-500 group-hover:text-rose-400 transition-colors">
              <Upload className="w-4 h-4" />
              <span className="text-[8px] tracking-widest uppercase font-bold text-center">Pick File</span>
            </div>
          )}
          <input type="file" onChange={handleChange} className="hidden" accept={type === 'image' ? 'image/*' : 'video/*'} />
        </label>
        
        <div className="flex-1 space-y-2">
          <input 
            type="text" 
            value={value}
            onChange={(e) => onUpload(e.target.value)}
            placeholder={type === 'image' ? "Or reference image web URL (https://...)" : "Or copy-paste video URL (https://...)"}
            className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-xs text-white placeholder:text-zinc-700 focus:outline-none focus:border-rose-500/20 transition-all font-sans"
          />
          {error && <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider">{error}</p>}
        </div>
      </div>
    </div>
  );
};

export default function Onboarding({ onComplete }: OnboardingProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<'finder' | 'seller' | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null); // Keep active user during detailed forms sequence
  const [authErrorMessage, setAuthErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');

  // Sign up fields
  const [authName, setAuthName] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  // Profile data collected dynamically after auth
  const [profileData, setProfileData] = useState({
    name: '',
    username: '',
    age: '',
    bio: '',
    location: '',
    city: '',
    state: '',
    country: '',
    hourly_rate: '',
    video_url: '',
    social_links: { instagram: '', twitter: '', linkedin: '' },
    category: 'Relationship',
    profile_photo: '',
    photos: ['', '', ''],
    videos: ['', ''],
    blurFace: false,
    can_travel: false,
    availability: 'Available'
  });

  const handleRoleSelect = (selectedRole: 'finder' | 'seller') => {
    setRole(selectedRole);
    setProfileData(prev => ({ 
      ...prev, 
      category: selectedRole === 'finder' ? 'Relationship' : 'Events' 
    }));
    setStep(2);
  };

  const handleNextStep = () => setStep(prev => prev + 1);
  const handleBackStep = () => setStep(prev => prev - 1);

  // STEP 2: Credentialed manual signup
  const handleManualSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthErrorMessage('');
    try {
      const signupRes = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName,
          username: authUsername,
          email: authEmail,
          password: authPassword,
          role: role
        })
      });
      const data = await signupRes.json();
      if (signupRes.ok) {
        setCurrentUser(data);
        setProfileData(prev => ({
          ...prev,
          name: data.name || authName,
          username: data.username || authUsername
        }));
        onComplete(data); // Put user session in active localStorage state
        setStep(3); // Onward to profile building/details step
      } else {
        setAuthErrorMessage(data.error || 'Failed to register account');
      }
    } catch (err) {
      setAuthErrorMessage('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Google Oauth Simulated signup helper
  const handleGoogleSignupSelect = async (selectedEmail: string, name: string, avatar: string) => {
    setLoading(true);
    setAuthErrorMessage('');
    setShowGoogleModal(false);
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: selectedEmail,
          name: name,
          avatarUrl: avatar,
          username: selectedEmail.split('@')[0],
          role: role
        })
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentUser(data);
        setProfileData(prev => ({
          ...prev,
          name: data.name || name,
          username: data.username || selectedEmail.split('@')[0],
          profile_photo: data.avatar_url || avatar
        }));
        onComplete(data);
        setStep(3);
      } else {
        setAuthErrorMessage(data.error || 'Google Authentication failed');
      }
    } catch (err) {
      setAuthErrorMessage('Google sign-up failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  // SUBMIT PROFILE: Final completion logic
  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setLoading(true);
    try {
      // 1. Update Profile in database
      const profileUpdates = {
        name: profileData.name,
        username: profileData.username,
        age: parseInt(profileData.age) || null,
        bio: profileData.bio,
        location: profileData.location || `${profileData.city || 'Miami'}, ${profileData.state || 'FL'}, ${profileData.country || 'USA'}`,
        city: profileData.city || profileData.location,
        state: profileData.state,
        country: profileData.country,
        hourly_rate: role === 'seller' ? parseFloat(profileData.hourly_rate) || 0 : 0,
        video_url: profileData.video_url,
        status: role === 'seller' ? 'pending_verification' : 'active',
        avatar_url: profileData.profile_photo || currentUser.avatar_url,
        category: profileData.category,
        can_travel: profileData.can_travel ? 1 : 0,
        availability: profileData.availability,
        social_links: profileData.social_links
      };

      const updateRes = await fetch(`/api/users/${currentUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileUpdates)
      });

      if (!updateRes.ok) {
        throw new Error('Failed to update user database profile.');
      }

      // 2. Add media items in user_media table if pictures or videos are specified
      const allMedia = [];
      if (profileData.profile_photo) {
        allMedia.push({ url: profileData.profile_photo, type: 'photo', is_profile: true });
      }
      profileData.photos.filter(p => p).forEach(url => {
        allMedia.push({ url, type: 'photo', is_profile: false });
      });
      profileData.videos.filter(v => v).forEach(url => {
        allMedia.push({ url, type: 'video', is_profile: false });
      });

      if (allMedia.length > 0) {
        await fetch('/api/user-media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: currentUser.id,
            media: allMedia,
            category: profileData.category
          })
        });
      }

      // 3. Sync full data back to app context
      const finalUserRes = await fetch(`/api/users/${currentUser.id}`);
      const finalUserData = await finalUserRes.json();
      onComplete(finalUserData);
      
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setAuthErrorMessage('An error occurred while saving your profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4 md:px-6 py-12 md:py-24 font-sans text-white relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-rose-900/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-900/10 blur-[150px] rounded-full" />
      </div>

      <div className="max-w-3xl w-full relative z-10">
        <AnimatePresence mode="wait">
          
          {/* STEP 1: Select Role */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="text-center space-y-12"
              id="role_selection_container"
            >
              <div className="space-y-4">
                <h1 className="text-5xl md:text-7xl font-display font-light tracking-tighter">Welcome to <span className="italic font-serif text-rose-500">Amore.</span></h1>
                <p className="text-zinc-400 text-lg md:text-xl font-light italic font-serif">How would you like to experience the marketplace?</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <button
                  onClick={() => handleRoleSelect('finder')}
                  className="group p-10 md:p-12 bg-white/5 rounded-[50px] border border-white/10 backdrop-blur-xl hover:border-rose-500/50 hover:shadow-2xl hover:shadow-rose-500/10 transition-all text-left space-y-8 cursor-pointer"
                  id="role_finder_btn"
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
                  className="group p-10 md:p-12 bg-white/5 rounded-[50px] border border-white/10 backdrop-blur-xl hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all text-left space-y-8 cursor-pointer"
                  id="role_seller_btn"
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

          {/* STEP 2: Unified Account Registration (Form credentials or Google mock selection) */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              className="bg-white/5 p-8 md:p-12 rounded-[50px] border border-white/10 backdrop-blur-xl shadow-2xl max-w-xl mx-auto"
              id="registration_auth_container"
            >
              <div className="mb-8 space-y-2">
                <h2 className="text-3xl md:text-4xl font-display font-light italic">
                  Create Member Account
                </h2>
                <p className="text-zinc-400 font-light text-sm italic font-serif">
                  Step 2 of 3: Connect with credentials to secure your identity.
                </p>
              </div>

              {authErrorMessage && (
                <div className="p-4 bg-rose-500/10 text-rose-500 text-xs rounded-2xl border border-rose-500/20 text-center mb-6">
                  {authErrorMessage}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGoogleModal(true)}
                className="w-full py-4 bg-zinc-900 border border-white/10 text-white rounded-2xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-zinc-800 transition-all hover:border-zinc-700 cursor-pointer mb-6"
                id="onboarding_google_btn"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.648 2.428-2.519 4.114-5.136 4.114-3.415 0-6.19-2.775-6.19-6.19s2.775-6.19 6.19-6.19c1.55 0 2.964.572 4.053 1.517l3.053-3.053C19.121 2.766 15.86 1.3 12.24 1.3 6.302 1.3 1.5 6.102 1.5 12.04s4.802 10.74 10.74 10.74c5.82 0 10.636-4.524 10.636-10.74 0-.64-.076-1.258-.21-1.854H12.24z"/>
                </svg>
                Continue with Google Option
              </button>

              <div className="relative flex py-4 items-center">
                <div className="flex-grow border-t border-white/5"></div>
                <span className="flex-shrink mx-4 text-[9px] text-zinc-600 uppercase tracking-widest font-bold">Or register manually</span>
                <div className="flex-grow border-t border-white/5"></div>
              </div>

              <form onSubmit={handleManualSignup} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Full Name</label>
                  <input
                    required
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Enter display name"
                    className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500/20"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Username</label>
                    <input
                      required
                      type="text"
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                      placeholder="e.g. lover_boy"
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Email Address</label>
                    <input
                      required
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500/20"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Secure Password</label>
                  <input
                    required
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-sm text-white focus:outline-none focus:border-rose-500/20"
                  />
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={handleBackStep}
                    className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-3xl font-bold uppercase tracking-widest text-[9px] transition-all cursor-pointer"
                  >
                    Back
                  </button>
                  <button 
                    type="submit"
                    disabled={loading || !authName || !authUsername || !authEmail || !authPassword}
                    className="flex-1 py-4 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.3em] text-[9px] hover:scale-[1.02] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? "Registering account..." : "Continue to Details"}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {/* STEP 3: Finder Onboarding (Simplified personal details, direct media device uploads, description, bio and compulsory profile image) */}
          {step === 3 && role === 'finder' && (
            <motion.div
              key="step3_finder"
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              className="bg-white/5 p-8 md:p-12 rounded-[50px] border border-white/10 backdrop-blur-xl shadow-2xl space-y-10"
              id="finder_details_container"
            >
              <div className="mb-4">
                <h2 className="text-3xl md:text-4xl font-display font-light italic">Tell Us About Yourself</h2>
                <p className="text-zinc-400 font-light text-sm italic font-serif">
                  Step 3 of 3: Provide details for a stranger to know you. No rigorous verification needed!
                </p>
              </div>

              {authErrorMessage && (
                <div className="p-4 bg-rose-500/10 text-rose-500 text-xs rounded-2xl border border-rose-500/20 text-center mb-4">
                  {authErrorMessage}
                </div>
              )}

              <form onSubmit={handleCompleteProfile} className="space-y-8">
                
                {/* Visual Identity Section */}
                <div className="space-y-6">
                  <h3 className="text-xs uppercase tracking-widest font-bold text-rose-400 border-b border-white/5 pb-2">1. Profile Pictures & Media</h3>
                  
                  {/* Compulsory Profile Photo upload */}
                  <MediaUploader 
                    label="Compulsory Profile Photo" 
                    required={true}
                    value={profileData.profile_photo}
                    onUpload={(url) => setProfileData(prev => ({ ...prev, profile_photo: url }))}
                    type="image"
                  />

                  {/* Optional Photos and videos uploads directly from device */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MediaUploader 
                      label="Additional Photo #1 (Optional)" 
                      value={profileData.photos[0]}
                      onUpload={(url) => {
                        const newPhotos = [...profileData.photos];
                        newPhotos[0] = url;
                        setProfileData(prev => ({ ...prev, photos: newPhotos }));
                      }}
                      type="image"
                    />
                    <MediaUploader 
                      label="Additional Photo #2 (Optional)" 
                      value={profileData.photos[1]}
                      onUpload={(url) => {
                        const newPhotos = [...profileData.photos];
                        newPhotos[1] = url;
                        setProfileData(prev => ({ ...prev, photos: newPhotos }));
                      }}
                      type="image"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <MediaUploader 
                      label="Introduce yourself via Video (Optional)" 
                      value={profileData.videos[0]}
                      onUpload={(url) => {
                        const newVideos = [...profileData.videos];
                        newVideos[0] = url;
                        setProfileData(prev => ({ ...prev, videos: newVideos }));
                      }}
                      type="video"
                    />
                    <MediaUploader 
                      label="Additional Video #2 (Optional)" 
                      value={profileData.videos[1]}
                      onUpload={(url) => {
                        const newVideos = [...profileData.videos];
                        newVideos[1] = url;
                        setProfileData(prev => ({ ...prev, videos: newVideos }));
                      }}
                      type="video"
                    />
                  </div>
                </div>

                {/* Personal Information Section */}
                <div className="space-y-6">
                  <h3 className="text-xs uppercase tracking-widest font-bold text-rose-400 border-b border-white/5 pb-2">2. Personal Details</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Display Name</label>
                      <input 
                        required
                        type="text"
                        value={profileData.name}
                        onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                        className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white placeholder:text-zinc-700 text-sm focus:outline-none"
                        placeholder="John Doe"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Amore Username</label>
                      <input 
                        required
                        type="text"
                        value={profileData.username}
                        onChange={(e) => setProfileData({...profileData, username: e.target.value})}
                        className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white placeholder:text-zinc-700 text-sm focus:outline-none"
                        placeholder="john_doe"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Age</label>
                      <input 
                        required
                        type="number"
                        value={profileData.age}
                        onChange={(e) => setProfileData({...profileData, age: e.target.value})}
                        className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                        placeholder="25"
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">City / State / Country</label>
                      <div className="relative">
                        <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-650" />
                        <input 
                          required
                          type="text"
                          value={profileData.location}
                          onChange={(e) => setProfileData({...profileData, location: e.target.value})}
                          className="w-full pl-12 pr-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                          placeholder="Miami, FL, USA"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Description & Bio</label>
                    <textarea 
                      required
                      value={profileData.bio}
                      onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
                      rows={5}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none resize-none font-sans"
                      placeholder="Write things a stranger needs to know to get matching with you (interests, desires, vibes, etc.)..."
                    />
                  </div>
                </div>

                {/* Submission action buttons */}
                <div className="flex gap-4 pt-6 border-t border-white/5">
                  <button 
                    type="button" 
                    onClick={handleBackStep}
                    className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-3xl font-bold uppercase tracking-widest text-[9px] transition-all cursor-pointer"
                  >
                    Back to Auth
                  </button>
                  <button 
                    type="submit"
                    disabled={loading || !profileData.bio || !profileData.profile_photo || !profileData.age || !profileData.location}
                    className="flex-1 py-4 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.3em] text-[9px] hover:scale-[1.02] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Creating Profile...' : 'Complete Profile & Match'}
                  </button>
                </div>

              </form>
            </motion.div>
          )}

          {/* STEP 3: Seller Profile Part A: Basic info + Media uploads with Direct computer uploads */}
          {step === 3 && role === 'seller' && (
            <motion.div
              key="step3_seller_media"
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              className="bg-white/5 p-8 md:p-12 rounded-[50px] border border-white/10 backdrop-blur-xl shadow-2xl space-y-8"
              id="seller_media_container"
            >
              <div className="mb-4">
                <h2 className="text-3xl md:text-4xl font-display font-light italic">Verify Professional Media</h2>
                <p className="text-zinc-400 font-light text-sm italic font-serif">
                  Step 3: Upload your professional representation. Direct computer files or URLs are supported.
                </p>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Age (Required)</label>
                    <input 
                      required
                      type="number"
                      value={profileData.age}
                      onChange={(e) => setProfileData({...profileData, age: e.target.value})}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                      placeholder="21"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">City / Location (Required)</label>
                    <input 
                      required
                      type="text"
                      value={profileData.location}
                      onChange={(e) => setProfileData({...profileData, location: e.target.value})}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                      placeholder="New York, NY"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">State / Province</label>
                    <input 
                      required
                      type="text"
                      value={profileData.state}
                      onChange={(e) => setProfileData({...profileData, state: e.target.value})}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                      placeholder="New York"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Country</label>
                    <input 
                      required
                      type="text"
                      value={profileData.country}
                      onChange={(e) => setProfileData({...profileData, country: e.target.value})}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                      placeholder="United States"
                    />
                  </div>
                </div>

                <div className="border-t border-white/5 pt-6 space-y-6">
                  {/* Compulsory Profile Photo (Upload/URL) */}
                  <MediaUploader 
                    label="Professional Profile Image" 
                    required={true}
                    value={profileData.profile_photo}
                    onUpload={(url) => setProfileData(prev => ({ ...prev, profile_photo: url }))}
                    type="image"
                  />

                  {/* Additional photos with upload options */}
                  <div className="space-y-3">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Upload Portfolio Photos (Min 3 recommended)</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {profileData.photos.map((url, i) => (
                        <MediaUploader 
                          key={i}
                          label={`Portfolio Photo #${i+1}`} 
                          value={url}
                          onUpload={(uploadUrl) => {
                            const newPhotos = [...profileData.photos];
                            newPhotos[i] = uploadUrl;
                            setProfileData(prev => ({ ...prev, photos: newPhotos }));
                          }}
                          type="image"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-6 border-t border-white/5">
                <button 
                  onClick={handleBackStep}
                  className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-3xl font-bold uppercase tracking-widest text-[9px] cursor-pointer"
                >
                  Back to Auth
                </button>
                <button 
                  onClick={handleNextStep}
                  disabled={!profileData.profile_photo || !profileData.age || !profileData.location}
                  className="flex-1 py-4 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.3em] text-[9px] hover:scale-[1.02] transition-all disabled:opacity-50 cursor-pointer"
                >
                  Continue to Professional Details
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Seller Profile Part B: Professional Details & Services */}
          {step === 4 && role === 'seller' && (
            <motion.div
              key="step4_seller_professional"
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              className="bg-white/5 p-8 md:p-12 rounded-[50px] border border-white/10 backdrop-blur-xl shadow-2xl space-y-6"
              id="seller_professional_container"
            >
              <div className="mb-4 space-y-2">
                <h2 className="text-3xl md:text-4xl font-display font-light italic">Define Your Companion Services</h2>
                <p className="text-zinc-400 font-light text-sm italic font-serif">
                  Step 4 of 4: Outline your categories, travel preference and validation logs.
                </p>
              </div>

              {authErrorMessage && (
                <div className="p-4 bg-rose-500/10 text-rose-500 text-xs rounded-2xl border border-rose-500/20 text-center mb-4">
                  {authErrorMessage}
                </div>
              )}

              <form onSubmit={handleCompleteProfile} className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Primary Category</label>
                    <select 
                      value={profileData.category}
                      onChange={(e) => setProfileData(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none appearance-none font-sans"
                    >
                      <option className="bg-zinc-950">Events</option>
                      <option className="bg-zinc-950">Companionship</option>
                      <option className="bg-zinc-950">Relationship</option>
                      <option className="bg-zinc-950">FWB</option>
                      <option className="bg-zinc-950">Linkup</option>
                      <option className="bg-zinc-950">Travel</option>
                      <option className="bg-zinc-950">Virtual</option>
                      <option className="bg-zinc-950">Dinner Date</option>
                      <option className="bg-zinc-950">Wedding Plus One</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Hourly Rate ($USD)</label>
                    <input 
                      required
                      type="number"
                      value={profileData.hourly_rate}
                      onChange={(e) => setProfileData({...profileData, hourly_rate: e.target.value})}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                      placeholder="100"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Professional Bio</label>
                  <textarea 
                    required
                    value={profileData.bio}
                    onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
                    rows={4}
                    className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none resize-none font-sans"
                    placeholder="Describe your companionship offerings and conversational skill sets in detail..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Availability Description</label>
                    <input 
                      required
                      type="text"
                      value={profileData.availability}
                      onChange={(e) => setProfileData({...profileData, availability: e.target.value})}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none"
                      placeholder="e.g. Weekends, Flexible schedule"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Verify Video Proof URL</label>
                    <input 
                      required
                      type="text"
                      value={profileData.video_url}
                      onChange={(e) => setProfileData({...profileData, video_url: e.target.value})}
                      className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 text-white text-sm focus:outline-none font-sans"
                      placeholder="YouTube presentation, Loom or Drive mp4"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Travel preference</label>
                  <div className="flex gap-4">
                    <button 
                      type="button"
                      onClick={() => setProfileData({...profileData, can_travel: true})}
                      className={`flex-1 py-4 rounded-2xl border text-[9px] font-bold uppercase tracking-widest cursor-pointer transition-all ${profileData.can_travel ? 'bg-white text-black border-white' : 'bg-white/5 text-zinc-500 border-white/10'}`}
                    >
                      Can Travel Globally
                    </button>
                    <button 
                      type="button"
                      onClick={() => setProfileData({...profileData, can_travel: false})}
                      className={`flex-1 py-4 rounded-2xl border text-[9px] font-bold uppercase tracking-widest cursor-pointer transition-all ${!profileData.can_travel ? 'bg-white text-black border-white' : 'bg-white/5 text-zinc-500 border-white/10'}`}
                    >
                      Local Meetings Only
                    </button>
                  </div>
                </div>

                <div className="p-6 bg-rose-500/5 rounded-3xl border border-rose-500/10 flex items-start gap-4">
                  <Shield className="w-6 h-6 text-rose-500 shrink-0 mt-1" />
                  <div className="text-[10px] text-zinc-500 leading-relaxed font-light">
                    Sellers must go through a background check validation before listing services. By submitting, you agree to our 10-day vetting process. Standard security rules protect your private identity logs.
                  </div>
                </div>

                <div className="flex gap-4 pt-6 border-t border-white/5">
                  <button 
                    type="button"
                    onClick={handleBackStep}
                    className="px-8 py-4 bg-white/5 hover:bg-white/10 text-white rounded-3xl font-bold uppercase tracking-widest text-[9px] cursor-pointer"
                  >
                    Back
                  </button>
                  <button 
                    type="submit"
                    disabled={loading || !profileData.bio || !profileData.video_url || !profileData.hourly_rate}
                    className="flex-1 py-4 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.3em] text-[9px] hover:scale-[1.02] transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? 'Submitting profile logs...' : 'Finish Onboarding & Review'}
                  </button>
                </div>
              </form>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

      {/* Google Simulated Selection Modal */}
      <AnimatePresence>
        {showGoogleModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-6">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-zinc-900 border border-white/10 rounded-[40px] max-w-sm w-full p-8 space-y-6 text-center shadow-2xl relative"
              id="google_onboarding_modal"
            >
              <button 
                onClick={() => setShowGoogleModal(false)}
                className="absolute top-6 right-6 text-zinc-500 hover:text-white font-mono text-lg cursor-pointer animate-none"
              >
                ✕
              </button>
              
              <div className="flex justify-center">
                <svg className="w-10 h-10" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.024 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.18c-.27 1.41-1.07 2.61-2.27 3.41v2.84h3.67c2.14-1.97 3.37-4.87 3.37-8.16z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.67-2.84c-1.01.67-2.31 1.08-3.61 1.08-2.78 0-5.13-1.88-5.97-4.41H2.18v2.93C4 20.65 7.74 23 12 23z"/>
                  <path fill="#FBBC05" d="M6.03 14.17c-.22-.67-.35-1.39-.35-2.13s.13-1.46.35-2.13V6.98H2.18C1.41 8.52 1 10.22 1 12s.41 3.48 1.18 5.02l3.85-2.85z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.74 1 4 3.35 2.18 6.98l3.85 2.85c.84-2.53 3.19-4.45 5.97-4.45z"/>
                </svg>
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-bold text-white font-display">Sign up with Google</h3>
                <p className="text-xs text-zinc-500 font-light">Select which simulated account to initialize in database</p>
              </div>

              <div className="space-y-3 pt-4">
                <button
                  type="button"
                  onClick={() => handleGoogleSignupSelect('snyprmay@gmail.com', 'Supreme Love Seeker', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200')}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-left group cursor-pointer"
                >
                  <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200" alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-white/10" />
                  <div>
                    <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">Supreme Love Seeker</p>
                    <p className="text-[10px] text-zinc-500 font-light">snyprmay@gmail.com</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleGoogleSignupSelect('elena.carter@gmail.com', 'Elena Carter', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200')}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-left group cursor-pointer"
                >
                  <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200" alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-white/10" />
                  <div>
                    <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">Elena Carter</p>
                    <p className="text-[10px] text-zinc-500 font-light">elena.carter@gmail.com</p>
                  </div>
                </button>

                {/* Custom input signup */}
                <div className="border-t border-white/10 pt-4 space-y-3 text-left">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Use another email</p>
                  <div className="relative">
                    <input 
                      type="email" 
                      placeholder="custom.email@gmail.com" 
                      value={customGoogleEmail}
                      onChange={(e) => setCustomGoogleEmail(e.target.value)}
                      className="w-full px-4 py-3 bg-white/5 text-xs rounded-xl border border-white/10 text-white placeholder:text-zinc-650 focus:outline-none focus:border-rose-500/20"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!customGoogleEmail.includes('@')}
                    onClick={() => handleGoogleSignupSelect(customGoogleEmail, customGoogleEmail.split('@')[0], 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200')}
                    className="w-full py-3 bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-rose-600 transition-all disabled:opacity-40 cursor-pointer"
                  >
                    Select this simulated Google Account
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
