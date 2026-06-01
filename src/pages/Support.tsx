import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  LifeBuoy, 
  AlertCircle, 
  Send, 
  Plus, 
  ChevronRight, 
  Clock, 
  CheckCircle2, 
  ShieldAlert,
  Bot,
  User,
  Search
} from 'lucide-react';
import { useAuth } from '../App';
import { useNotification } from '../contexts/NotificationContext';

interface Ticket {
  id: number;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  created_at: string;
}

interface Message {
  id: number;
  sender_id: number;
  message: string;
  is_admin: boolean;
  created_at: string;
}

interface Dispute {
  id: number;
  order_id: number;
  reason: string;
  status: string;
  created_at: string;
}

export default function Support() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const [activeTab, setActiveTab] = useState<'ai' | 'tickets' | 'disputes'>('ai');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [ticketMessages, setTicketMessages] = useState<Message[]>([]);
  const [isCreatingTicket, setIsCreatingTicket] = useState(false);
  const [newTicket, setNewTicket] = useState({ subject: '', message: '', priority: 'medium' });
  const [newMessage, setNewMessage] = useState('');
  const [aiQuery, setAiQuery] = useState('');
  const [aiChat, setAiChat] = useState<{ role: 'user' | 'ai', content: string }[]>([
    { role: 'ai', content: `Hello ${user?.name}, I'm your Amore AI Concierge. How can I assist you today?` }
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      fetchTickets();
      fetchDisputes();
    }
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiChat, ticketMessages]);

  const fetchTickets = async () => {
    try {
      const res = await fetch(`/api/support/tickets/${user?.id}`);
      const data = await res.json();
      setTickets(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDisputes = async () => {
    try {
      const res = await fetch('/api/admin/disputes'); // For now, reuse admin route or create user specific one
      const data = await res.json();
      // Filter for user's disputes if needed, but the admin route might return all
      // In a real app, we'd have /api/users/:id/disputes
      setDisputes(data.filter((d: any) => d.initiator_id === user?.id));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTicketDetails = async (ticketId: number) => {
    try {
      const res = await fetch(`/api/support/ticket-details/${ticketId}`);
      const data = await res.json();
      setSelectedTicket(data.ticket);
      setTicketMessages(data.messages);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          ...newTicket
        })
      });
      if (res.ok) {
        showNotification('Support ticket created successfully', 'success');
        setIsCreatingTicket(false);
        setNewTicket({ subject: '', message: '', priority: 'medium' });
        fetchTickets();
      }
    } catch (err) {
      showNotification('Failed to create ticket', 'error');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedTicket) return;

    try {
      const res = await fetch(`/api/support/tickets/${selectedTicket.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: user?.id,
          message: newMessage,
          isAdmin: false
        })
      });
      if (res.ok) {
        setNewMessage('');
        fetchTicketDetails(selectedTicket.id);
      }
    } catch (err) {
      showNotification('Failed to send message', 'error');
    }
  };

  const handleAiQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim() || isAiLoading) return;

    const userMsg = aiQuery;
    setAiQuery('');
    setAiChat(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsAiLoading(true);

    try {
      const res = await fetch('/api/ai/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: userMsg,
          userContext: user
        })
      });
      const data = await res.json();
      setAiChat(prev => [...prev, { role: 'ai', content: data.response }]);
    } catch (err) {
      setAiChat(prev => [...prev, { role: 'ai', content: "I'm sorry, I encountered an error. Please try again or create a support ticket." }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'text-emerald-400 bg-emerald-400/10';
      case 'in_progress': return 'text-amber-400 bg-amber-400/10';
      case 'resolved': return 'text-blue-400 bg-blue-400/10';
      case 'closed': return 'text-zinc-500 bg-zinc-500/10';
      default: return 'text-zinc-400 bg-zinc-400/10';
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-20 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-light tracking-tight mb-2">Support <span className="italic serif text-emerald-500">Concierge</span></h1>
          <p className="text-zinc-400">How can we help you today, {user?.name}?</p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-8 border-b border-white/10 mb-8">
          {[
            { id: 'ai', label: 'AI Assistant', icon: Bot },
            { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy },
            { id: 'disputes', label: 'Disputes', icon: ShieldAlert },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 pb-4 text-sm font-medium transition-colors relative ${
                activeTab === tab.id ? 'text-emerald-500' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {activeTab === tab.id && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500"
                />
              )}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2">
            <AnimatePresence mode="wait">
              {activeTab === 'ai' && (
                <motion.div
                  key="ai-tab"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-zinc-900/50 border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[600px]"
                >
                  <div className="p-4 border-b border-white/10 bg-white/5 flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                      <Bot className="w-5 h-5 text-emerald-500" />
                    </div>
                    <div>
                      <h3 className="font-medium">Amore AI Concierge</h3>
                      <p className="text-xs text-emerald-500">Online & Ready to Help</p>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {aiChat.map((msg, i) => (
                      <div
                        key={i}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[80%] p-4 rounded-2xl ${
                          msg.role === 'user' 
                            ? 'bg-emerald-600 text-white rounded-tr-none' 
                            : 'bg-zinc-800 text-zinc-200 rounded-tl-none'
                        }`}>
                          <p className="text-sm leading-relaxed">{msg.content}</p>
                        </div>
                      </div>
                    ))}
                    {isAiLoading && (
                      <div className="flex justify-start">
                        <div className="bg-zinc-800 p-4 rounded-2xl rounded-tl-none flex items-center space-x-2">
                          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce" />
                          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form onSubmit={handleAiQuery} className="p-4 bg-white/5 border-t border-white/10">
                    <div className="relative">
                      <input
                        type="text"
                        value={aiQuery}
                        onChange={(e) => setAiQuery(e.target.value)}
                        placeholder="Ask me anything about Amore..."
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:border-emerald-500 transition-colors"
                      />
                      <button
                        type="submit"
                        disabled={isAiLoading}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </form>
                </motion.div>
              )}

              {activeTab === 'tickets' && (
                <motion.div
                  key="tickets-tab"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  {selectedTicket ? (
                    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[600px]">
                      <div className="p-4 border-b border-white/10 bg-white/5 flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <button 
                            onClick={() => setSelectedTicket(null)}
                            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
                          >
                            <ChevronRight className="w-5 h-5 rotate-180" />
                          </button>
                          <div>
                            <h3 className="font-medium">{selectedTicket.subject}</h3>
                            <p className="text-xs text-zinc-500">Ticket #{selectedTicket.id}</p>
                          </div>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusColor(selectedTicket.status)}`}>
                          {selectedTicket.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {/* Original Message */}
                        <div className="flex space-x-4">
                          <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center flex-shrink-0">
                            <User className="w-5 h-5 text-zinc-400" />
                          </div>
                          <div className="flex-1">
                            <div className="bg-zinc-800/50 p-4 rounded-2xl border border-white/5">
                              <p className="text-sm text-zinc-300">{selectedTicket.message}</p>
                            </div>
                            <p className="text-[10px] text-zinc-500 mt-2 ml-2">
                              {new Date(selectedTicket.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {/* Messages */}
                        {ticketMessages.map((msg) => (
                          <div key={msg.id} className={`flex space-x-4 ${msg.is_admin ? '' : 'flex-row-reverse space-x-reverse'}`}>
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                              msg.is_admin ? 'bg-emerald-500/20' : 'bg-zinc-800'
                            }`}>
                              {msg.is_admin ? <Bot className="w-5 h-5 text-emerald-500" /> : <User className="w-5 h-5 text-zinc-400" />}
                            </div>
                            <div className={`flex-1 ${msg.is_admin ? '' : 'text-right'}`}>
                              <div className={`p-4 rounded-2xl border ${
                                msg.is_admin 
                                  ? 'bg-emerald-500/10 border-emerald-500/20 text-zinc-200' 
                                  : 'bg-zinc-800/50 border-white/5 text-zinc-300'
                              }`}>
                                <p className="text-sm">{msg.message}</p>
                              </div>
                              <p className="text-[10px] text-zinc-500 mt-2 px-2">
                                {new Date(msg.created_at).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                        <div ref={chatEndRef} />
                      </div>

                      <form onSubmit={handleSendMessage} className="p-4 bg-white/5 border-t border-white/10">
                        <div className="relative">
                          <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Type your reply..."
                            className="w-full bg-zinc-900 border border-white/10 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:border-emerald-500 transition-colors"
                          />
                          <button
                            type="submit"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-emerald-500 hover:bg-emerald-500/10 rounded-lg transition-colors"
                          >
                            <Send className="w-5 h-5" />
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {tickets.length === 0 ? (
                        <div className="text-center py-20 bg-zinc-900/30 rounded-2xl border border-dashed border-white/10">
                          <LifeBuoy className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                          <h3 className="text-lg font-medium text-zinc-400">No active tickets</h3>
                          <p className="text-sm text-zinc-500 mb-6">Need help? Create a new support ticket below.</p>
                          <button
                            onClick={() => setIsCreatingTicket(true)}
                            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-full transition-colors inline-flex items-center space-x-2"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Create Ticket</span>
                          </button>
                        </div>
                      ) : (
                        tickets.map((ticket) => (
                          <button
                            key={ticket.id}
                            onClick={() => fetchTicketDetails(ticket.id)}
                            className="bg-zinc-900/50 border border-white/10 p-6 rounded-2xl hover:border-emerald-500/50 transition-all text-left group"
                          >
                            <div className="flex justify-between items-start mb-4">
                              <div>
                                <h3 className="font-medium text-lg mb-1 group-hover:text-emerald-500 transition-colors">{ticket.subject}</h3>
                                <p className="text-sm text-zinc-500 line-clamp-1">{ticket.message}</p>
                              </div>
                              <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusColor(ticket.status)}`}>
                                {ticket.status.replace('_', ' ')}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs text-zinc-500">
                              <div className="flex items-center space-x-4">
                                <span className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                                </span>
                                <span className={`flex items-center space-x-1 ${
                                  ticket.priority === 'high' ? 'text-rose-400' : 
                                  ticket.priority === 'medium' ? 'text-amber-400' : 'text-blue-400'
                                }`}>
                                  <AlertCircle className="w-3 h-3" />
                                  <span className="capitalize">{ticket.priority} Priority</span>
                                </span>
                              </div>
                              <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'disputes' && (
                <motion.div
                  key="disputes-tab"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-6"
                >
                  {disputes.length === 0 ? (
                    <div className="text-center py-20 bg-zinc-900/30 rounded-2xl border border-dashed border-white/10">
                      <ShieldAlert className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-zinc-400">No active disputes</h3>
                      <p className="text-sm text-zinc-500">Disputes are handled with extreme care and privacy.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4">
                      {disputes.map((dispute) => (
                        <div
                          key={dispute.id}
                          className="bg-zinc-900/50 border border-white/10 p-6 rounded-2xl"
                        >
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="font-medium text-lg mb-1">Order Dispute #{dispute.order_id}</h3>
                              <p className="text-sm text-zinc-400">{dispute.reason}</p>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              dispute.status === 'pending' ? 'text-amber-400 bg-amber-400/10' : 'text-emerald-400 bg-emerald-400/10'
                            }`}>
                              {dispute.status}
                            </span>
                          </div>
                          <div className="flex items-center space-x-4 text-xs text-zinc-500">
                            <span className="flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>Opened on {new Date(dispute.created_at).toLocaleDateString()}</span>
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-medium mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button 
                  onClick={() => {
                    setActiveTab('tickets');
                    setIsCreatingTicket(true);
                  }}
                  className="w-full p-4 bg-emerald-600/10 border border-emerald-500/20 rounded-xl flex items-center space-x-3 hover:bg-emerald-600/20 transition-colors group"
                >
                  <Plus className="w-5 h-5 text-emerald-500" />
                  <span className="text-sm font-medium text-emerald-500">New Support Ticket</span>
                </button>
                <button className="w-full p-4 bg-zinc-800/50 border border-white/5 rounded-xl flex items-center space-x-3 hover:bg-zinc-800 transition-colors">
                  <ShieldAlert className="w-5 h-5 text-rose-500" />
                  <span className="text-sm font-medium">Report a Safety Issue</span>
                </button>
              </div>
            </div>

            {/* FAQ / Resources */}
            <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-medium mb-4">Common Questions</h3>
              <div className="space-y-4">
                {[
                  "How does the escrow system work?",
                  "What is the 'Safe-word' feature?",
                  "How do I upgrade my membership?",
                  "What happens during a dispute?"
                ].map((q, i) => (
                  <button key={i} className="w-full text-left text-sm text-zinc-400 hover:text-emerald-500 transition-colors flex items-center justify-between group">
                    <span>{q}</span>
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-all" />
                  </button>
                ))}
              </div>
            </div>

            {/* Contact Info */}
            <div className="bg-emerald-600/5 border border-emerald-500/10 rounded-2xl p-6">
              <div className="flex items-center space-x-3 mb-4">
                <LifeBuoy className="w-5 h-5 text-emerald-500" />
                <h3 className="text-lg font-medium text-emerald-500">Direct Support</h3>
              </div>
              <p className="text-sm text-zinc-400 mb-4 leading-relaxed">
                Our elite support team is available 24/7 for Black Card members.
              </p>
              <div className="space-y-2 text-xs text-zinc-500">
                <p>Email: concierge@amore.luxury</p>
                <p>Priority Line: +1 (888) AMORE-LUX</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create Ticket Modal */}
      <AnimatePresence>
        {isCreatingTicket && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-white/10 rounded-2xl p-8 w-full max-w-lg relative"
            >
              <h2 className="text-2xl font-light mb-6">Create <span className="italic serif text-emerald-500">Support Ticket</span></h2>
              
              <form onSubmit={handleCreateTicket} className="space-y-6">
                <div>
                  <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">Subject</label>
                  <input
                    type="text"
                    required
                    value={newTicket.subject}
                    onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })}
                    placeholder="Brief summary of the issue"
                    className="w-full bg-zinc-800 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">Priority</label>
                  <select
                    value={newTicket.priority}
                    onChange={(e) => setNewTicket({ ...newTicket, priority: e.target.value as any })}
                    className="w-full bg-zinc-800 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
                  >
                    <option value="low">Low - General Question</option>
                    <option value="medium">Medium - Technical Issue</option>
                    <option value="high">High - Urgent / Payment</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">Message</label>
                  <textarea
                    required
                    rows={4}
                    value={newTicket.message}
                    onChange={(e) => setNewTicket({ ...newTicket, message: e.target.value })}
                    placeholder="Describe your issue in detail..."
                    className="w-full bg-zinc-800 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors resize-none"
                  />
                </div>

                <div className="flex space-x-4">
                  <button
                    type="button"
                    onClick={() => setIsCreatingTicket(false)}
                    className="flex-1 py-3 border border-white/10 rounded-xl hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors font-medium"
                  >
                    Submit Ticket
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
