import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Send, User, ArrowLeft, MoreVertical, Shield, Image as ImageIcon, Video, PlusCircle, X, Clock, DollarSign, Phone, PhoneOff, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import VideoCall from '../components/VideoCall';
import { aiService } from '../services/aiService';
import { cryptoService } from '../services/cryptoService';

interface ChatProps {
  user: any;
}

import { useSocket } from '../contexts/SocketContext';

export default function Chat({ user }: ChatProps) {
  const { otherId } = useParams();
  const navigate = useNavigate();
  const { 
    sendMessage: sendSocketMessage, 
    sendTyping, 
    typingUsers, 
    onlineUsers, 
    lastMessage,
    sendCallRequest,
    sendCallResponse,
    sendSignal,
    incomingCall,
    callResponse,
    callSignal
  } = useSocket();
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState<any>(null);
  const [activeOrder, setActiveOrder] = useState<any>(null);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [isCallActive, setIsCallActive] = useState(false);
  const [isOutgoingCall, setIsOutgoingCall] = useState(false);
  const [isIncomingCall, setIsIncomingCall] = useState(false);
  const [isModerating, setIsModerating] = useState(false);
  const [offerData, setOfferData] = useState({
    description: '',
    price: '',
    delivery: '1'
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<any>(null);

  useEffect(() => {
    fetchOtherUser();
    fetchMessages();
    fetchActiveOrder();
    initE2EE();
  }, [otherId]);

  const initE2EE = async () => {
    const pubKey = await cryptoService.initKeys(user.id);
    // If user's public key is not registered, update it
    if (user && !user.public_key) {
      await fetch(`/api/users/${user.id}/public-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicKey: pubKey })
      });
    }
  };

  useEffect(() => {
    if (user.status === 'restricted') {
      alert('Your account is restricted. You cannot send messages.');
      navigate('/dashboard');
    }
  }, [user.status]);

  useEffect(() => {
    if (incomingCall && incomingCall.senderId === parseInt(otherId!)) {
      setIsIncomingCall(true);
    }
  }, [incomingCall, otherId]);

  useEffect(() => {
    if (callResponse && callResponse.senderId === parseInt(otherId!)) {
      if (callResponse.accepted) {
        setIsOutgoingCall(false);
        setIsCallActive(true);
      } else {
        setIsOutgoingCall(false);
        alert(`${otherUser?.name} declined the call.`);
      }
    }
  }, [callResponse, otherId, otherUser]);

  useEffect(() => {
    const handleInboundMessage = async () => {
      if (lastMessage) {
        if ((lastMessage.sender_id === user.id && lastMessage.receiver_id === parseInt(otherId!)) ||
            (lastMessage.sender_id === parseInt(otherId!) && lastMessage.receiver_id === user.id)) {
          
          let processedMsg = lastMessage;
          if (lastMessage.is_encrypted && lastMessage.receiver_id === user.id) {
            try {
              const decrypted = await cryptoService.decrypt(lastMessage.content);
              processedMsg = { ...lastMessage, content: decrypted };
            } catch (e) {
              processedMsg = { ...lastMessage, content: "[Encrypted Message]" };
            }
          }

          setMessages(prev => {
            if (prev.find(m => m.id === processedMsg.id)) return prev;
            return [...prev, processedMsg];
          });
        }
      }
    };
    handleInboundMessage();
  }, [lastMessage, otherId, user.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const fetchActiveOrder = async () => {
    try {
      const res = await fetch(`/api/orders/active/${user.id}/${otherId}`);
      const data = await res.json();
      setActiveOrder(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchOtherUser = async () => {
    try {
      const res = await fetch(`/api/users/${otherId}`);
      const data = await res.json();
      setOtherUser(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/messages/${user.id}/${otherId}`);
      const data = await res.json();
      
      const decryptedMessages = await Promise.all(data.map(async (msg: any) => {
        if (msg.is_encrypted) {
          try {
            const decrypted = await cryptoService.decrypt(msg.content);
            return { ...msg, content: decrypted };
          } catch (e) {
            return { ...msg, content: "[Encrypted Message - Unable to Decrypt]" };
          }
        }
        return msg;
      }));

      setMessages(decryptedMessages);
    } catch (e) {
      console.error(e);
    }
  };

  const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);
    
    sendTyping(parseInt(otherId!), true);
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(parseInt(otherId!), false);
    }, 2000);
  };

  const sendMessage = async (e?: React.FormEvent, content?: string, type: 'text' | 'image' | 'video' | 'offer' = 'text', metadata?: any) => {
    if (e) e.preventDefault();
    const finalContent = content || newMessage;
    if (!finalContent.trim() && type === 'text') return;

    if (user.status === 'restricted') {
      alert('Your account is restricted.');
      return;
    }

    // AI Moderation for Disloyalty
    if (type === 'text') {
      setIsModerating(true);
      try {
        const moderation = await aiService.checkDisloyalty(finalContent);
        if (moderation.isDisloyal) {
          const res = await fetch(`/api/users/${user.id}/flag`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason: moderation.reason })
          });
          const data = await res.json();
          
          alert(`WARNING: Your message was flagged for a policy violation: ${moderation.reason}. Attempting to move communication or payment off-platform is strictly prohibited. Your account has been flagged (${data.flagCount}/3).`);
          
          if (data.restricted) {
            navigate('/dashboard');
            return;
          }
          
          setIsModerating(false);
          return; // Block the message
        }
      } catch (err) {
        console.error("Moderation error:", err);
      } finally {
        setIsModerating(false);
      }
    }

    // Safe-word detection
    if (activeOrder?.safe_word && finalContent.toLowerCase().includes(activeOrder.safe_word.toLowerCase())) {
      handleSafeWordTrigger();
    }

    // Encryption
    let contentToSubmit = finalContent;
    let isEncrypted = false;
    if (otherUser?.public_key) {
      contentToSubmit = await cryptoService.encrypt(finalContent, otherUser.public_key);
      isEncrypted = true;
    }

    sendSocketMessage(parseInt(otherId!), contentToSubmit, isEncrypted, type);
    
    if (!content) {
      setNewMessage('');
      sendTyping(parseInt(otherId!), false);
    }
  };

  const handleSafeWordTrigger = async () => {
    try {
      // Get GPS location
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      await fetch('/api/safety/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: activeOrder.id,
          userId: user.id,
          type: 'panic',
          lat: position.coords.latitude,
          lng: position.coords.longitude
        })
      });
      alert('SAFE-WORD DETECTED. A discreet panic alert has been sent to our safety team.');
    } catch (e) {
      console.error('Safe-word trigger error:', e);
      // Fallback if GPS fails
      await fetch('/api/safety/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: activeOrder.id,
          userId: user.id,
          type: 'panic',
          lat: 0,
          lng: 0
        })
      });
      alert('SAFE-WORD DETECTED. Panic alert sent (Location unavailable).');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsModerating(true);
    try {
      // Convert to base64 for AI moderation
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.readAsDataURL(file);
      });

      const base64 = await base64Promise;
      const moderation = await aiService.moderateMedia(base64, file.type);

      if (!moderation.isSafe) {
        const res = await fetch(`/api/users/${user.id}/flag`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: `Media Flag: ${moderation.reason}` })
        });
        const data = await res.json();
        
        alert(`WARNING: Your media was flagged: ${moderation.reason}. Sharing contact info or inappropriate content is prohibited. Your account has been flagged (${data.flagCount}/3).`);
        
        if (data.restricted) {
          navigate('/dashboard');
          return;
        }
        return;
      }
    } catch (err) {
      console.error("Media moderation error:", err);
    } finally {
      setIsModerating(false);
    }

    // In a real app, we'd upload to S3/Cloudinary and get a URL
    // For this demo, we'll use a placeholder URL
    const isVideo = file.type.startsWith('video/');
    const url = isVideo ? 'https://www.w3schools.com/html/mov_bbb.mp4' : `https://picsum.photos/seed/${Date.now()}/800/600`;
    
    sendMessage(undefined, url, isVideo ? 'video' : 'image');
  };

  const handleSendOffer = () => {
    sendMessage(undefined, offerData.description, 'offer', {
      price: parseFloat(offerData.price),
      delivery: parseInt(offerData.delivery)
    });
    setShowOfferModal(false);
    setOfferData({ description: '', price: '', delivery: '1' });
  };

  const handleAcceptOffer = async (msg: any) => {
    // Navigate to payment page for the custom offer
    navigate(`/payment`, { state: { 
      offerId: msg.id, 
      amount: msg.metadata.price,
      sellerId: msg.sender_id,
      description: msg.content
    }});
  };

  const handleStartCall = () => {
    sendCallRequest(parseInt(otherId!));
    setIsOutgoingCall(true);
  };

  const handleAcceptCall = () => {
    sendCallResponse(parseInt(otherId!), true);
    setIsIncomingCall(false);
    setIsCallActive(true);
  };

  const handleDeclineCall = () => {
    sendCallResponse(parseInt(otherId!), false);
    setIsIncomingCall(false);
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-80px)] md:h-[calc(100vh-140px)] mt-20 md:mt-28 flex flex-col bg-zinc-950 md:rounded-[32px] md:border md:border-white/10 md:shadow-2xl overflow-hidden md:mb-4">
      {/* Header */}
      <div className="p-3 md:p-4 border-b border-white/5 flex items-center justify-between bg-zinc-900/50 backdrop-blur-xl z-10">
        <div className="flex items-center gap-2 md:gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-white/5 rounded-full transition-colors text-white">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="relative">
              <div className="w-8 h-8 md:w-10 md:h-10 bg-zinc-800 rounded-full flex items-center justify-center overflow-hidden border border-white/10 shadow-sm">
                {otherUser?.avatar_url ? (
                  <img src={otherUser.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 md:w-5 md:h-5 text-zinc-500" />
                )}
              </div>
              {onlineUsers.includes(parseInt(otherId!)) && (
                <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-zinc-900 rounded-full" />
              )}
            </div>
            <div>
              <div className="font-bold text-sm md:text-base tracking-tight text-white">{otherUser?.name || 'Loading...'}</div>
              <div className={`text-[10px] flex items-center gap-1 font-bold uppercase tracking-widest ${onlineUsers.includes(parseInt(otherId!)) ? 'text-emerald-500' : 'text-zinc-500'}`}>
                {onlineUsers.includes(parseInt(otherId!)) ? 'Online' : 'Offline'}
                {typingUsers[parseInt(otherId!)] && <span className="text-rose-400 animate-pulse ml-1">• typing...</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleStartCall}
            className="p-2.5 bg-white/5 hover:bg-rose-500 hover:text-white rounded-xl transition-all text-zinc-400 active:scale-95"
            title="Start Video Consultation"
          >
            <Video className="w-5 h-5" />
          </button>
          <button className="p-2.5 hover:bg-white/5 rounded-xl transition-colors text-zinc-400">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 bg-zinc-950 no-scrollbar"
      >
        {messages.map((msg, idx) => {
          const isMe = msg.sender_id === user.id;
          const showAvatar = idx === 0 || messages[idx-1].sender_id !== msg.sender_id;
          
          return (
            <motion.div 
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-[85%] md:max-w-[70%] flex gap-3 ${
                  isMe ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                {!isMe && (
                  <div className="w-8 h-8 flex-shrink-0 mt-auto">
                    {showAvatar && (
                      otherUser?.avatar_url ? (
                        <img src={otherUser.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover border border-white/10" />
                      ) : (
                        <div className="w-8 h-8 bg-zinc-900 rounded-full flex items-center justify-center border border-white/10">
                          <User className="w-4 h-4 text-zinc-600" />
                        </div>
                      )
                    )}
                  </div>
                )}
                
                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <div 
                    className={`px-4 py-2.5 md:py-3 rounded-2xl text-sm shadow-xl ${
                      isMe 
                        ? 'bg-rose-500 text-white rounded-br-none' 
                        : 'bg-zinc-900 text-zinc-100 rounded-bl-none border border-white/10'
                    }`}
                  >
                    {msg.type === 'image' ? (
                      <img src={msg.content} alt="" className="rounded-lg max-w-full h-auto" />
                    ) : msg.type === 'video' ? (
                      <video src={msg.content} controls className="rounded-lg max-w-full h-auto" />
                    ) : msg.type === 'offer' ? (
                      <div className="space-y-4 p-2 min-w-[240px]">
                        <div className="flex items-center gap-2 text-rose-300 font-bold uppercase tracking-widest text-[10px]">
                          <DollarSign className="w-4 h-4" /> Custom Offer
                        </div>
                        <p className="text-base font-medium">{msg.content}</p>
                        <div className="grid grid-cols-2 gap-4 py-3 border-y border-white/10">
                          <div className="space-y-1">
                            <div className="text-[8px] uppercase tracking-widest text-zinc-500 font-bold">Price</div>
                            <div className="text-lg font-bold">${msg.metadata?.price}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[8px] uppercase tracking-widest text-zinc-500 font-bold">Delivery</div>
                            <div className="text-lg font-bold">{msg.metadata?.delivery} Days</div>
                          </div>
                        </div>
                        {!isMe && (
                          <button 
                            onClick={() => handleAcceptOffer(msg)}
                            className="w-full py-3 bg-rose-500 text-white rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20"
                          >
                            Accept & Pay
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>
                  <span className="text-[9px] mt-1 opacity-40 font-bold uppercase tracking-widest px-1">
                    {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
        {typingUsers[parseInt(otherId!)] && (
          <div className="flex justify-start gap-3">
            <div className="w-8 h-8 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center">
              <User className="w-4 h-4 text-zinc-600" />
            </div>
            <div className="bg-zinc-900 border border-white/10 px-4 py-3 rounded-2xl rounded-tl-none flex gap-1 items-center">
              <div className="w-1 h-1 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-1 h-1 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-1 h-1 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-3 md:p-4 bg-zinc-900/50 backdrop-blur-xl border-t border-white/5">
        <div className="max-w-3xl mx-auto flex flex-col gap-3">
          {isModerating && (
            <div className="flex items-center gap-2 text-[10px] text-rose-400 font-bold uppercase tracking-widest animate-pulse">
              <Shield className="w-3 h-3" /> AI Safety Check in progress...
            </div>
          )}
          
          <form onSubmit={(e) => sendMessage(e)} className="flex gap-2 md:gap-4 items-center">
            <div className="flex items-center gap-1 md:gap-2">
              <button 
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-2 md:p-3 text-zinc-500 hover:text-rose-500 hover:bg-white/5 rounded-xl transition-all"
              >
                <ImageIcon className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*,video/*"
                onChange={handleFileUpload}
              />
              {user.role === 'seller' && (
                <button 
                  type="button"
                  onClick={() => setShowOfferModal(true)}
                  className="p-2 md:p-3 text-zinc-500 hover:text-rose-500 hover:bg-white/5 rounded-xl transition-all"
                  title="Create Custom Offer"
                >
                  <PlusCircle className="w-5 h-5" />
                </button>
              )}
            </div>
            <div className="flex-1 relative">
              <input 
                type="text"
                value={newMessage}
                onChange={handleTyping}
                disabled={isModerating}
                placeholder={isModerating ? "Verifying message..." : "Type your message..."}
                className="w-full px-5 md:px-6 py-3 bg-zinc-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all border border-white/10 text-white placeholder:text-zinc-500 disabled:opacity-50"
              />
            </div>
            <button 
              type="submit"
              disabled={!newMessage.trim() || isModerating}
              className="p-3 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20 disabled:opacity-50 disabled:shadow-none active:scale-95"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>

      {/* Call Overlays */}
      <AnimatePresence>
        {isOutgoingCall && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-zinc-950/90 backdrop-blur-xl flex flex-col items-center justify-center"
          >
            <div className="w-24 h-24 bg-zinc-800 rounded-full flex items-center justify-center animate-pulse mb-8">
              <Video className="w-10 h-10 text-zinc-500" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">Calling {otherUser?.name}...</h3>
            <p className="text-zinc-500 text-sm mb-12">Waiting for consultation to begin</p>
            <button 
              onClick={() => setIsOutgoingCall(false)}
              className="w-16 h-16 bg-rose-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-rose-500/20"
            >
              <PhoneOff className="w-8 h-8" />
            </button>
          </motion.div>
        )}

        {isIncomingCall && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-8 left-8 right-8 md:left-auto md:right-8 md:w-96 z-[150] bg-zinc-900 rounded-[32px] p-6 border border-white/10 shadow-2xl"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center">
                <Video className="w-6 h-6 text-emerald-500" />
              </div>
              <div>
                <h4 className="text-white font-bold">Incoming Consultation</h4>
                <p className="text-zinc-500 text-xs">{otherUser?.name} is calling...</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={handleDeclineCall}
                className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-xs font-bold uppercase tracking-widest transition-all"
              >
                Decline
              </button>
              <button 
                onClick={handleAcceptCall}
                className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold uppercase tracking-widest transition-all shadow-lg shadow-emerald-500/20"
              >
                Accept
              </button>
            </div>
          </motion.div>
        )}

        {isCallActive && (
          <VideoCall 
            user={user}
            otherUser={otherUser}
            isIncoming={!!incomingCall}
            onClose={() => setIsCallActive(false)}
            sendSignal={sendSignal}
            incomingSignal={callSignal}
          />
        )}
      </AnimatePresence>

      {/* Custom Offer Modal */}
      <AnimatePresence>
        {showOfferModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOfferModal(false)}
              className="absolute inset-0 bg-zinc-950/90 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-zinc-900 rounded-[40px] p-8 md:p-12 shadow-2xl border border-white/10"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-display italic">Create <span className="text-rose-500">Offer</span></h2>
                <button onClick={() => setShowOfferModal(false)} className="p-2 hover:bg-white/5 rounded-full text-zinc-500">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Description</label>
                  <textarea 
                    value={offerData.description}
                    onChange={(e) => setOfferData({...offerData, description: e.target.value})}
                    rows={4}
                    className="w-full px-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white placeholder:text-zinc-700 resize-none"
                    placeholder="Describe what you will provide..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Price ($)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input 
                        type="number"
                        value={offerData.price}
                        onChange={(e) => setOfferData({...offerData, price: e.target.value})}
                        className="w-full pl-10 pr-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white"
                        placeholder="50"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-[0.3em] text-zinc-500 font-bold">Delivery (Days)</label>
                    <div className="relative">
                      <Clock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input 
                        type="number"
                        value={offerData.delivery}
                        onChange={(e) => setOfferData({...offerData, delivery: e.target.value})}
                        className="w-full pl-10 pr-6 py-4 bg-white/5 rounded-2xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all text-sm text-white"
                        placeholder="1"
                      />
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleSendOffer}
                  disabled={!offerData.description || !offerData.price}
                  className="w-full py-6 bg-rose-500 text-white rounded-3xl font-bold uppercase tracking-[0.4em] text-xs hover:bg-rose-600 transition-all shadow-2xl shadow-rose-500/30 disabled:opacity-50"
                >
                  Send Custom Offer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
