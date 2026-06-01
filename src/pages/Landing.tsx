import React from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { 
  Heart, Shield, Star, ArrowRight, CheckCircle, 
  Globe, Lock, Sparkles, Users, Play, MapPin,
  Search, MessageSquare
} from 'lucide-react';

import { SmartImage } from '../components/SmartImage';

export default function Landing() {
  const navigate = useNavigate();

  const categories = [
    { name: 'Relationship', img: 'https://images.unsplash.com/photo-1516589174184-c685266e430c?auto=format&fit=crop&q=80&w=800', desc: 'Deep emotional connections and long-term companionship for the discerning soul.' },
    { name: 'FWB', img: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=800', desc: 'Casual, respectful, and mutually beneficial arrangements with complete discretion.' },
    { name: 'Linkup', img: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=800', desc: 'Spontaneous meetings and exciting social encounters in the world\'s most vibrant cities.' },
    { name: 'Travel', img: 'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?auto=format&fit=crop&q=80&w=800', desc: 'World-class travel companions for your global adventures and cultural explorations.' },
  ];

  const featuredMembers = [
    { name: 'Isabella', role: 'Elite Companion', location: 'Paris, France', img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=600' },
    { name: 'Alexander', role: 'Travel Partner', location: 'Dubai, UAE', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=600' },
    { name: 'Sophia', role: 'Event Date', location: 'New York, USA', img: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=600' },
    { name: 'Julian', role: 'Virtual Presence', location: 'London, UK', img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=600' },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-20">
        {/* Background Image with Overlay */}
        <div className="absolute inset-0 z-0">
          <SmartImage 
            src="https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&q=80&w=2000" 
            alt="Luxury Lifestyle" 
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/90 via-zinc-950/50 to-zinc-950" />
        </div>

        {/* Atmospheric Glows */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-rose-900/10 blur-[150px] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-indigo-900/10 blur-[150px] rounded-full" />
        </div>

        <div className="relative z-10 max-w-6xl mx-auto text-center space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-8"
          >
            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-xl mb-4">
              <Sparkles className="w-4 h-4 text-rose-500 animate-pulse" />
              <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-zinc-300">
                The World's Most Exclusive Marketplace
              </span>
            </div>
            
            <h1 className="text-6xl md:text-[140px] font-display font-light tracking-tighter leading-[0.85] text-white">
              Elegance in <br />
              <span className="italic font-serif text-rose-500 drop-shadow-2xl">Connection.</span>
            </h1>
            
            <p className="text-lg md:text-3xl text-zinc-400 max-w-4xl mx-auto font-serif italic font-light leading-relaxed px-4">
              "Where professional excellence meets the art of companionship. 
              A curated sanctuary for those who appreciate the finer things in life."
            </p>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 1 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-8"
          >
            <button
              onClick={() => navigate('/onboarding')}
              className="group relative w-full sm:w-auto px-14 py-6 bg-rose-500 text-white text-[10px] uppercase tracking-[0.4em] font-bold rounded-full overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-rose-500/30"
            >
              <span className="relative z-10">Begin Your Journey</span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>
            <button
              onClick={() => navigate('/marketplace')}
              className="w-full sm:w-auto px-14 py-6 bg-white/5 border border-white/10 text-white text-[10px] uppercase tracking-[0.4em] font-bold rounded-full hover:bg-white/10 transition-all backdrop-blur-xl border-white/20"
            >
              Explore Collection
            </button>
          </motion.div>
        </div>
      </section>

      {/* Featured Members Section */}
      <section className="py-32 px-6 bg-zinc-950">
        <div className="max-w-7xl mx-auto space-y-20">
          <div className="flex flex-col md:flex-row justify-between items-end gap-8">
            <div className="space-y-4">
              <h2 className="text-5xl md:text-7xl font-display font-light tracking-tighter">Elite <span className="italic font-serif text-rose-500">Presence.</span></h2>
              <p className="text-zinc-500 text-lg font-light max-w-xl">Discover our most distinguished members, verified for their exceptional grace and professional standards.</p>
            </div>
            <button 
              onClick={() => navigate('/marketplace')}
              className="flex items-center gap-3 text-rose-500 font-bold uppercase tracking-widest text-xs hover:gap-5 transition-all"
            >
              View All Members <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {featuredMembers.map((member, i) => (
              <motion.div
                key={member.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.8 }}
                viewport={{ once: true }}
                className="group relative aspect-[3/4] rounded-[48px] overflow-hidden border border-white/5"
              >
                <SmartImage 
                  src={member.img} 
                  alt={member.name} 
                  width={600}
                  height={800}
                  className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent opacity-80" />
                <div className="absolute bottom-10 left-10 right-10 space-y-2">
                  <div className="flex items-center gap-2 text-rose-500">
                    <Star className="w-3 h-3 fill-current" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Top Rated</span>
                  </div>
                  <h3 className="text-3xl font-display font-light">{member.name}</h3>
                  <div className="flex flex-col gap-1 text-zinc-400 text-xs font-light">
                    <span>{member.role}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {member.location}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Global Presence Section */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-12"
          >
            <div className="space-y-6">
              <h2 className="text-5xl md:text-8xl font-display font-light tracking-tighter leading-tight">
                Global <br />
                <span className="italic font-serif text-rose-500">Sophistication.</span>
              </h2>
              <p className="text-lg md:text-xl text-zinc-400 font-light leading-relaxed max-w-xl">
                From the private lounges of London to the vibrant penthouses of Dubai, 
                Amore connects you with elite companions in every major global hub. 
                Our network spans across continents, ensuring you never have to 
                compromise on quality, wherever your journey takes you.
              </p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="p-8 bg-white/5 rounded-[40px] border border-white/10 backdrop-blur-xl space-y-4">
                <Globe className="w-8 h-8 text-rose-500" />
                <h4 className="text-xl font-display italic">Universal Access</h4>
                <p className="text-xs text-zinc-500 font-light leading-relaxed">
                  Seamlessly connect with verified members across 50+ countries and 200+ major cities worldwide.
                </p>
              </div>
              <div className="p-8 bg-white/5 rounded-[40px] border border-white/10 backdrop-blur-xl space-y-4">
                <MapPin className="w-8 h-8 text-indigo-500" />
                <h4 className="text-xl font-display italic">Local Expertise</h4>
                <p className="text-xs text-zinc-500 font-light leading-relaxed">
                  Find companions who know the hidden gems of their cities, providing an authentic local experience.
                </p>
              </div>
            </div>
          </motion.div>

          <div className="relative aspect-square">
            <div className="absolute inset-0 bg-gradient-to-tr from-rose-500/20 to-indigo-500/20 blur-[100px] rounded-full animate-pulse" />
            <div className="relative z-10 w-full h-full rounded-full border border-white/10 flex items-center justify-center overflow-hidden group">
              <img 
                src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=1000" 
                alt="Global Network" 
                className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-[3000ms]"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-zinc-950/40" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center space-y-2">
                  <div className="text-6xl md:text-8xl font-display font-light text-white">50+</div>
                  <div className="text-[10px] uppercase tracking-[0.4em] text-rose-500 font-bold">Countries Represented</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy Section */}
      <section className="py-32 px-6 relative overflow-hidden bg-zinc-900/20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-10"
          >
            <div className="space-y-4">
              <h2 className="text-6xl md:text-8xl font-display font-light tracking-tighter leading-tight">
                A Global Standard <br />
                <span className="italic font-serif text-rose-500">of Excellence.</span>
              </h2>
              <p className="text-xl text-zinc-400 font-light leading-relaxed max-w-xl">
                Amore is more than a marketplace; it's a global movement redefining how we connect. 
                Our platform connects discerning individuals with verified companions who embody 
                sophistication and grace.
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-12 pt-8">
              <div className="space-y-3">
                <div className="text-5xl font-display text-rose-500">100%</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Verified Profiles</div>
                <p className="text-xs text-zinc-600 font-light">Rigorous multi-stage vetting for every member.</p>
              </div>
              <div className="space-y-3">
                <div className="text-5xl font-display text-rose-500">24/7</div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 font-bold">Concierge Support</div>
                <p className="text-xs text-zinc-600 font-light">Dedicated assistance for your every need.</p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative"
          >
            <div className="aspect-[4/5] rounded-[80px] overflow-hidden border border-white/10 shadow-2xl relative z-10 group">
              <img 
                src="https://images.unsplash.com/photo-1520333789090-1afc82db536a?auto=format&fit=crop&q=80&w=1000" 
                alt="Elegance" 
                className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-rose-500/10 mix-blend-overlay" />
            </div>
            <div className="absolute -top-16 -right-16 w-80 h-80 bg-rose-500/10 blur-[100px] rounded-full" />
            <div className="absolute -bottom-16 -left-16 w-80 h-80 bg-indigo-500/10 blur-[100px] rounded-full" />
          </motion.div>
        </div>
      </section>

      {/* Categories Showcase */}
      <section className="py-32 px-6 bg-zinc-900/30">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-5xl font-display font-light tracking-tighter">Curated Experiences</h2>
            <p className="text-zinc-500 uppercase tracking-[0.3em] text-[10px] font-bold">Tailored to your lifestyle</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {categories.map((cat, i) => (
              <motion.div
                key={cat.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="group relative aspect-[3/4] rounded-[40px] overflow-hidden cursor-pointer"
              >
                <img 
                  src={cat.img} 
                  alt={cat.name} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                <div className="absolute bottom-8 left-8 right-8">
                  <h3 className="text-2xl font-display italic font-light mb-2">{cat.name}</h3>
                  <p className="text-zinc-400 text-[10px] font-light mb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-500">{cat.desc}</p>
                  <div className="h-[1px] w-0 group-hover:w-full bg-rose-500 transition-all duration-500" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-32 px-6 bg-zinc-950">
        <div className="max-w-7xl mx-auto space-y-24">
          <div className="text-center space-y-6">
            <h2 className="text-5xl md:text-8xl font-display font-light tracking-tighter">The Amore <span className="italic font-serif text-rose-500">Experience.</span></h2>
            <p className="text-zinc-500 uppercase tracking-[0.4em] text-[10px] font-bold">A seamless journey from discovery to connection</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {[
              { 
                step: '01', 
                title: 'Curated Discovery', 
                desc: 'Browse our exclusive collection of verified members, filtered by location, expertise, and shared interests.',
                icon: Search
              },
              { 
                step: '02', 
                title: 'Secure Connection', 
                desc: 'Engage in discreet conversations through our encrypted platform and finalize arrangements with Amore Escrow.',
                icon: MessageSquare
              },
              { 
                step: '03', 
                title: 'Unforgettable Moments', 
                desc: 'Experience professional companionship that transcends expectations, built on mutual respect and excellence.',
                icon: Sparkles
              }
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.2 }}
                viewport={{ once: true }}
                className="relative p-12 bg-white/5 rounded-[60px] border border-white/10 group hover:border-rose-500/30 transition-all"
              >
                <div className="absolute -top-6 -left-6 w-20 h-20 bg-zinc-950 border border-white/10 rounded-full flex items-center justify-center text-rose-500 font-display text-2xl italic group-hover:scale-110 transition-transform">
                  {item.step}
                </div>
                <div className="space-y-6 pt-4">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                    <item.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-3xl font-display font-light italic">{item.title}</h3>
                  <p className="text-zinc-500 font-light leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-32 px-6 bg-zinc-900/10 relative overflow-hidden">
        <div className="max-w-7xl mx-auto space-y-24">
          <div className="text-center space-y-6">
            <h2 className="text-5xl md:text-8xl font-display font-light tracking-tighter">Voices of <span className="italic font-serif text-rose-500">Excellence.</span></h2>
            <p className="text-zinc-500 uppercase tracking-[0.4em] text-[10px] font-bold">What our members say about their journey</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
            {[
              {
                quote: "Amore has completely redefined my social life. The level of professionalism and grace I've encountered is truly world-class.",
                author: "James W.",
                role: "Elite Member",
                avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200"
              },
              {
                quote: "The discretion and security provided by the platform allow me to connect with confidence. It's the only place I trust.",
                author: "Elena R.",
                role: "Verified Seller",
                avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200"
              },
              {
                quote: "From the concierge support to the quality of connections, every detail is handled with absolute elegance.",
                author: "David L.",
                role: "Global Traveler",
                avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200"
              }
            ].map((t, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="p-12 bg-white/5 rounded-[60px] border border-white/10 backdrop-blur-xl space-y-8 relative group"
              >
                <div className="absolute top-10 right-10 text-rose-500/20">
                  <Heart className="w-12 h-12 fill-current" />
                </div>
                <p className="text-xl md:text-2xl text-zinc-300 font-serif italic font-light leading-relaxed relative z-10">
                  "{t.quote}"
                </p>
                <div className="flex items-center gap-4 pt-4">
                  <img 
                    src={t.avatar} 
                    alt={t.author} 
                    className="w-12 h-12 rounded-full object-cover border border-white/10"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <div className="font-display italic text-white">{t.author}</div>
                    <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust & Safety */}
      <section className="py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="bg-zinc-900/50 border border-white/5 rounded-[80px] p-12 md:p-24 grid grid-cols-1 lg:grid-cols-3 gap-16">
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-[24px] bg-rose-500/10 flex items-center justify-center text-rose-500">
                <Shield className="w-8 h-8" />
              </div>
              <h3 className="text-3xl font-display font-light italic">Discreet & Secure</h3>
              <p className="text-zinc-500 font-light leading-relaxed">
                Your privacy is our ultimate priority. We employ military-grade encryption and strict data protocols to ensure your journey remains entirely private.
              </p>
            </div>
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-[24px] bg-indigo-500/10 flex items-center justify-center text-indigo-500">
                <Lock className="w-8 h-8" />
              </div>
              <h3 className="text-3xl font-display font-light italic">Escrow Protection</h3>
              <p className="text-zinc-500 font-light leading-relaxed">
                Our proprietary Amore Escrow system ensures that funds are only released upon mutual satisfaction, providing a safe environment for all transactions.
              </p>
            </div>
            <div className="space-y-6">
              <div className="w-16 h-16 rounded-[24px] bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-3xl font-display font-light italic">Verified Excellence</h3>
              <p className="text-zinc-500 font-light leading-relaxed">
                Every seller on our platform undergoes a multi-stage verification process, including video proof and background checks, to maintain our global standard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Safety & Privacy Deep Dive */}
      <section className="py-32 px-6 bg-zinc-950">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative order-2 lg:order-1"
          >
            <div className="aspect-square rounded-[80px] overflow-hidden border border-white/10 shadow-2xl group">
              <img 
                src="https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&q=80&w=1000" 
                alt="Privacy" 
                className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-[3000ms]"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-950/80 via-transparent to-zinc-950/80" />
            </div>
            <div className="absolute -top-12 -left-12 w-64 h-64 bg-rose-500/10 blur-[100px] rounded-full" />
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="space-y-12 order-1 lg:order-2"
          >
            <div className="space-y-6">
              <h2 className="text-5xl md:text-8xl font-display font-light tracking-tighter leading-tight">
                Sanctuary of <br />
                <span className="italic font-serif text-rose-500">Privacy.</span>
              </h2>
              <p className="text-lg md:text-xl text-zinc-400 font-light leading-relaxed">
                In a world of constant exposure, Amore provides a rare sanctuary. 
                Our platform is built on the foundation of absolute discretion, 
                ensuring that your personal journey remains your own.
              </p>
            </div>

            <div className="space-y-8">
              {[
                { title: 'End-to-End Encryption', desc: 'All communications are protected by military-grade protocols.' },
                { title: 'Identity Protection', desc: 'Choose how much of yourself to reveal with our flexible privacy controls.' },
                { title: 'Secure Transactions', desc: 'Our proprietary escrow system protects every financial interaction.' }
              ].map((item, i) => (
                <div key={i} className="flex gap-6 group">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-rose-500 group-hover:bg-rose-500 group-hover:text-white transition-all">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xl font-display italic">{item.title}</h4>
                    <p className="text-sm text-zinc-500 font-light">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="max-w-5xl mx-auto text-center space-y-12 relative z-10">
          <h2 className="text-6xl md:text-[100px] font-display font-light tracking-tighter leading-tight">
            Ready to experience <br />
            <span className="italic font-serif text-rose-500">true elegance?</span>
          </h2>
          <p className="text-xl text-zinc-400 font-light max-w-2xl mx-auto">
            Join thousands of discerning individuals who have found their perfect connection on Amore.
          </p>
          <button
            onClick={() => navigate('/onboarding')}
            className="px-16 py-6 bg-white text-black text-xs uppercase tracking-[0.4em] font-bold rounded-full hover:bg-zinc-200 transition-all hover:scale-105 active:scale-95 shadow-2xl"
          >
            Join the Elite
          </button>
        </div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-rose-500/5 blur-[120px] rounded-full pointer-events-none" />
      </section>
    </div>
  );
}
