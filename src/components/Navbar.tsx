import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Heart, Search, Bell, MessageSquare, User, LogOut, LayoutDashboard, ShoppingBag, Menu, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SmartMatch } from './SmartMatch';

const Navbar = ({ user, onLogout }: { user: any, onLogout: () => void }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSmartMatchOpen, setIsSmartMatchOpen] = useState(false);

  const isLanding = location.pathname === '/';

  const navLinks = [
    { name: 'Marketplace', path: '/marketplace' },
    { name: 'Lounge', path: '/lounge' },
    { name: 'Dashboard', path: '/dashboard', auth: true },
    { name: 'Membership', path: '/membership', auth: true },
    { name: 'Admin', path: '/admin', admin: true },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-[100] transition-all duration-500 bg-zinc-950/50 backdrop-blur-xl border-b border-white/5">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-12">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-all group-hover:scale-110 bg-rose-500 shadow-lg shadow-rose-500/20">
              <Heart className="text-white w-6 h-6 fill-current" />
            </div>
            <span className="font-display font-bold text-2xl tracking-tighter uppercase text-white">Amore</span>
          </Link>
          
          <div className="hidden lg:flex items-center gap-8 text-[11px] uppercase tracking-[0.2em] font-bold">
            {navLinks.filter(link => (!link.auth || user) && (!link.admin || user?.role === 'admin')).map(link => (
              <Link 
                key={link.path} 
                to={link.path} 
                className="text-zinc-400 hover:text-white transition-colors"
              >
                {link.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4 md:gap-6">
          <button 
            onClick={() => setIsSmartMatchOpen(true)}
            className="hidden md:flex items-center gap-2 px-4 py-2 bg-rose-500/10 border border-rose-500/20 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] text-rose-500 hover:bg-rose-500 hover:text-white transition-all group"
          >
            <Sparkles className="w-3 h-3 group-hover:animate-pulse" />
            Smart Match
          </button>

          {user ? (
            <>
              <div className="hidden md:flex items-center gap-4">
                <button className="p-2 rounded-full transition-colors text-zinc-400 hover:bg-white/10 hover:text-white">
                  <Bell className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => navigate('/chat/list')}
                  className="p-2 rounded-full transition-colors text-zinc-400 hover:bg-white/10 hover:text-white"
                >
                  <MessageSquare className="w-5 h-5" />
                </button>
              </div>
              
              <div className="flex items-center gap-3 md:gap-4 md:pl-6 md:border-l border-white/10">
                <div className="text-right hidden sm:block">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-white">{user.name}</div>
                  <div className="text-[8px] text-zinc-500 uppercase tracking-widest">{user.role}</div>
                </div>
                <button 
                  onClick={() => navigate('/dashboard')}
                  className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-zinc-900 border-2 border-white/20 flex items-center justify-center text-zinc-400 overflow-hidden hover:scale-105 transition-transform"
                >
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </button>
                <button 
                  onClick={onLogout}
                  className="p-2 rounded-full transition-colors text-zinc-400 hover:bg-white/10 hover:text-rose-500"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4 md:gap-8">
              <Link to="/auth" className="text-[10px] md:text-[11px] uppercase tracking-[0.2em] font-bold transition-colors text-zinc-400 hover:text-white">Log In</Link>
              <Link to="/onboarding" className="bg-rose-500 text-white px-5 md:px-8 py-2.5 md:py-3 rounded-full text-[10px] md:text-[11px] uppercase tracking-[0.2em] font-bold hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20 hover:scale-105 active:scale-95">Join</Link>
            </div>
          )}

          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="lg:hidden p-2 rounded-full transition-colors text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t bg-zinc-950 border-white/5"
          >
            <div className="px-6 py-8 flex flex-col gap-6">
              {navLinks.filter(link => (!link.auth || user) && (!link.admin || user?.role === 'admin')).map(link => (
                <Link 
                  key={link.path} 
                  to={link.path} 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-sm uppercase tracking-[0.2em] font-bold text-zinc-400 hover:text-white"
                >
                  {link.name}
                </Link>
              ))}
              {!user && (
                <Link 
                  to="/auth" 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="text-sm uppercase tracking-[0.2em] font-bold text-zinc-400 hover:text-white"
                >
                  Login
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SmartMatch 
        isOpen={isSmartMatchOpen} 
        onClose={() => setIsSmartMatchOpen(false)} 
        user={user}
      />
    </nav>
  );
};

export default Navbar;
