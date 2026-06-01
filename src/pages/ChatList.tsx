import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, User, Search, ArrowRight, Clock } from 'lucide-react';
import { motion } from 'motion/react';

interface ChatListProps {
  user: any;
}

export default function ChatList({ user }: ChatListProps) {
  const navigate = useNavigate();
  const [chats, setChats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChats();
  }, []);

  const fetchChats = async () => {
    try {
      // This endpoint should return a list of users the current user has messaged
      const res = await fetch(`/api/messages/chats/${user.id}`);
      const data = await res.json();
      setChats(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 md:py-12 px-4 md:px-6 font-sans pt-24 md:pt-32 min-h-screen">
      <div className="space-y-6 md:space-y-8">
        <div className="flex justify-between items-end">
          <div className="space-y-2">
            <h1 className="text-4xl md:text-5xl font-display font-light tracking-tighter text-white">Messages</h1>
            <p className="text-zinc-400 text-sm md:text-base">Connect with your companions and discuss services.</p>
          </div>
        </div>

        <div className="bg-zinc-900/50 backdrop-blur-xl rounded-[32px] md:rounded-[40px] border border-white/10 shadow-2xl overflow-hidden">
          <div className="p-4 md:p-6 border-b border-white/5 bg-white/5">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input 
                placeholder="Search conversations..."
                className="w-full pl-12 pr-4 py-3 bg-zinc-950/50 rounded-xl md:rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white placeholder:text-zinc-600"
              />
            </div>
          </div>

          <div className="divide-y divide-white/5">
            {loading ? (
              [1,2,3].map(i => (
                <div key={i} className="p-4 md:p-6 animate-pulse flex gap-4">
                  <div className="w-12 h-12 md:w-14 md:h-14 bg-white/5 rounded-xl md:rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-white/5 rounded w-1/4" />
                    <div className="h-3 bg-white/5 rounded w-1/2" />
                  </div>
                </div>
              ))
            ) : chats.length > 0 ? (
              chats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => navigate(`/chat/${chat.id}`)}
                  className="w-full p-4 md:p-6 flex items-center gap-4 md:gap-6 hover:bg-white/5 transition-all group text-left"
                >
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 md:w-16 md:h-16 bg-zinc-800 rounded-xl md:rounded-2xl flex items-center justify-center text-zinc-500 overflow-hidden border border-white/10 shadow-sm">
                      {chat.avatar_url ? (
                        <img src={chat.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-5 h-5 md:w-6 md:h-6" />
                      )}
                    </div>
                    {chat.online && (
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 md:w-4 md:h-4 bg-emerald-500 rounded-full border-2 border-zinc-900" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-bold text-base md:text-lg text-white group-hover:text-rose-500 transition-colors truncate pr-2">{chat.name}</h3>
                      <span className="text-[8px] md:text-[10px] text-zinc-500 uppercase tracking-widest font-bold flex items-center gap-1 whitespace-nowrap">
                        <Clock className="w-2.5 h-2.5 md:w-3 md:h-3" /> {chat.last_message_time || 'Just now'}
                      </span>
                    </div>
                    <p className="text-zinc-400 text-xs md:text-sm truncate font-light">
                      {chat.last_message || 'Start a conversation...'}
                    </p>
                  </div>

                  <ArrowRight className="w-4 h-4 md:w-5 md:h-5 text-zinc-700 group-hover:text-rose-500 group-hover:translate-x-1 transition-all flex-shrink-0" />
                </button>
              ))
            ) : (
              <div className="p-12 md:p-20 text-center space-y-4">
                <div className="w-16 h-16 md:w-20 md:h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto text-zinc-800">
                  <MessageSquare className="w-8 h-8 md:w-10 md:h-10" />
                </div>
                <p className="text-zinc-500 text-sm md:text-base">No active conversations yet.</p>
                <button 
                  onClick={() => navigate('/marketplace')}
                  className="text-rose-500 font-bold hover:text-rose-400 transition-colors text-xs md:text-sm uppercase tracking-widest"
                >
                  Browse Marketplace
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
