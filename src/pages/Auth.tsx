import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, ArrowRight, Mail, Lock, Shield } from 'lucide-react';

interface AuthProps {
  onLogin: (user: any) => void;
}

export default function Auth({ onLogin }: AuthProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState(''); // Stores email or username
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok) {
        onLogin(data);
        navigate('/dashboard');
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (e) {
      setError('Connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSelect = async (selectedEmail: string, name: string, avatar: string) => {
    setLoading(true);
    setError('');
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
          role: 'finder' // Default, can be adjusted in onboarding if new
        })
      });
      const data = await res.json();
      if (res.ok) {
        onLogin(data);
        if (data.status === 'pending_onboarding') {
          navigate('/onboarding');
        } else {
          navigate('/dashboard');
        }
      } else {
        setError(data.error || 'Google Sign-In failed');
      }
    } catch (e) {
      setError('Google Sign-In failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-6 py-12 font-sans relative overflow-hidden">
      {/* atmospheric glows */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-rose-900/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-900/10 blur-[150px] rounded-full" />
      </div>

      <div className="max-w-md w-full relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/5 backdrop-blur-xl p-10 rounded-[40px] border border-white/10 shadow-2xl"
          id="auth_card"
        >
          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-rose-500 rounded-2xl flex items-center justify-center text-white mx-auto mb-6 shadow-lg shadow-rose-500/20" id="brand_icon">
              <Heart className="w-8 h-8 fill-current" />
            </div>
            <h1 className="text-3xl font-display font-light tracking-tighter mb-2 text-white italic">Welcome Back</h1>
            <p className="text-zinc-400 text-sm font-light italic font-serif">Sign in to continue your Amore journey.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {error && (
              <div className="p-4 bg-rose-500/10 text-rose-500 text-xs rounded-2xl border border-rose-500/20 text-center" id="auth_error">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Email Address or Username</label>
              <div className="relative">
                <Mail className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input 
                  required
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-14 pr-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700 font-sans"
                  placeholder="john@example.com or john_doe"
                  id="email_input"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Password</label>
              <div className="relative">
                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
                <input 
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-14 pr-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-white placeholder:text-zinc-700"
                  placeholder="••••••••"
                  id="password_input"
                />
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-white text-black rounded-2xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-zinc-200 transition-all shadow-xl shadow-white/5 disabled:opacity-50 cursor-pointer"
              id="submit_login_btn"
            >
              {loading ? 'Authenticating...' : 'Sign In'} <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex py-5 items-center">
            <div className="flex-grow border-t border-white/5"></div>
            <span className="flex-shrink mx-4 text-[10px] text-zinc-500 uppercase tracking-widest font-bold">or connect securely with</span>
            <div className="flex-grow border-t border-white/5"></div>
          </div>

          <button
            type="button"
            onClick={() => setShowGoogleModal(true)}
            className="w-full py-4 bg-zinc-900 border border-white/10 text-white rounded-2xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-zinc-800 transition-all hover:border-zinc-700 cursor-pointer"
            id="google_login_btn"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.648 2.428-2.519 4.114-5.136 4.114-3.415 0-6.19-2.775-6.19-6.19s2.775-6.19 6.19-6.19c1.55 0 2.964.572 4.053 1.517l3.053-3.053C19.121 2.766 15.86 1.3 12.24 1.3 6.302 1.3 1.5 6.102 1.5 12.04s4.802 10.74 10.74 10.74c5.82 0 10.636-4.524 10.636-10.74 0-.64-.076-1.258-.21-1.854H12.24z"/>
            </svg>
            Continue with Google
          </button>

          <div className="mt-10 text-center space-y-4">
            <p className="text-xs text-zinc-500 font-light">
              Don't have an account? <Link to="/onboarding" className="text-rose-500 font-bold hover:underline">Join Amore</Link>
            </p>
            <div className="flex items-center justify-center gap-2 text-[10px] text-zinc-600 uppercase tracking-widest font-bold">
              <Shield className="w-3 h-3" /> Secure Authentication
            </div>
          </div>
        </motion.div>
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
              id="google_modal"
            >
              <button 
                onClick={() => setShowGoogleModal(false)}
                className="absolute top-6 right-6 text-zinc-500 hover:text-white font-mono text-lg cursor-pointer"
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
                <h3 className="text-xl font-bold text-white font-display">Sign in with Google</h3>
                <p className="text-xs text-zinc-500 font-light">Choose an account to continue to Amore Marketplace</p>
              </div>

              <div className="space-y-3 pt-4">
                {/* Supreme Admin Custom User representation */}
                <button
                  type="button"
                  onClick={() => handleGoogleSelect('snyprmay@gmail.com', 'Supreme Love Seeker', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200')}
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
                  onClick={() => handleGoogleSelect('elena.carter@gmail.com', 'Elena Carter', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200')}
                  className="w-full flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-left group cursor-pointer"
                >
                  <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200" alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-white/10" />
                  <div>
                    <p className="text-xs font-bold text-white group-hover:text-rose-400 transition-colors">Elena Carter</p>
                    <p className="text-[10px] text-zinc-500 font-light">elena.carter@gmail.com</p>
                  </div>
                </button>

                {/* Form to type any custom google account */}
                <div className="border-t border-white/10 pt-4 space-y-3 text-left">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Use another account</p>
                  <div className="relative">
                    <input 
                      type="email" 
                      placeholder="Type any Google Email..." 
                      value={customGoogleEmail}
                      onChange={(e) => setCustomGoogleEmail(e.target.value)}
                      className="w-full px-4 py-3 bg-white/5 text-xs rounded-xl border border-white/10 text-white placeholder:text-zinc-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={!customGoogleEmail.includes('@')}
                    onClick={() => handleGoogleSelect(customGoogleEmail, customGoogleEmail.split('@')[0], 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200')}
                    className="w-full py-3 bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-rose-600 transition-all disabled:opacity-40 cursor-pointer"
                  >
                    Use typed Google Account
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
