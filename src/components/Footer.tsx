import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Globe, MapPin } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="py-24 px-6 border-t border-white/5 bg-zinc-950 relative z-10">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-16 mb-24">
          <div className="space-y-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-rose-500 rounded-lg flex items-center justify-center">
                <Heart className="w-5 h-5 text-white fill-current" />
              </div>
              <span className="font-display font-bold text-xl tracking-tighter uppercase text-white">Amore</span>
            </div>
            <p className="text-zinc-500 text-sm font-light leading-relaxed">
              The world's premier marketplace for professional companionship and meaningful connections.
            </p>
          </div>
          <div className="space-y-6">
            <h4 className="text-[10px] uppercase tracking-[0.3em] font-bold text-zinc-300">Platform</h4>
            <ul className="space-y-4 text-sm text-zinc-500 font-light">
              <li><Link to="/marketplace" className="hover:text-rose-500 transition-colors">Marketplace</Link></li>
              <li><Link to="/safety" className="hover:text-rose-500 transition-colors">Trust & Safety</Link></li>
              <li><Link to="/support" className="hover:text-rose-500 transition-colors">Support Center</Link></li>
              <li><Link to="/onboarding" className="hover:text-rose-500 transition-colors">Become a Seller</Link></li>
            </ul>
          </div>
          <div className="space-y-6">
            <h4 className="text-[10px] uppercase tracking-[0.3em] font-bold text-zinc-300">Company</h4>
            <ul className="space-y-4 text-sm text-zinc-500 font-light">
              <li><Link to="/about" className="hover:text-rose-500 transition-colors">Our Story</Link></li>
              <li><Link to="/press" className="hover:text-rose-500 transition-colors">Press</Link></li>
              <li><Link to="/careers" className="hover:text-rose-500 transition-colors">Careers</Link></li>
            </ul>
          </div>
          <div className="space-y-6">
            <h4 className="text-[10px] uppercase tracking-[0.3em] font-bold text-zinc-300">Legal</h4>
            <ul className="space-y-4 text-sm text-zinc-500 font-light">
              <li><Link to="/terms" className="hover:text-rose-500 transition-colors">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-rose-500 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/cookies" className="hover:text-rose-500 transition-colors">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="flex flex-col md:flex-row justify-between items-center gap-8 pt-12 border-t border-white/5">
          <p className="text-zinc-600 text-[10px] uppercase tracking-[0.2em]">
            &copy; 2026 Amore International. All rights reserved.
          </p>
          <div className="flex gap-6">
            <Globe className="w-4 h-4 text-zinc-600 hover:text-rose-500 cursor-pointer transition-colors" />
            <MapPin className="w-4 h-4 text-zinc-600 hover:text-rose-500 cursor-pointer transition-colors" />
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
