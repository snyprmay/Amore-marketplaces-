import React, { useState, useEffect } from 'react';
import { Shield, Users, DollarSign, AlertTriangle, LifeBuoy, ChevronRight, Send, Clock, Bot, User } from 'lucide-react';

const AdminPortal = () => {
  const [stats, setStats] = useState<any>(null);
  const [pendingSellers, setPendingSellers] = useState<any[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  const [ticketMessages, setTicketMessages] = useState<any[]>([]);
  const [adminReply, setAdminReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stats');

  useEffect(() => {
    fetchStats();
    fetchPendingSellers();
    fetchVerificationRequests();
    fetchDisputes();
    fetchTickets();
    fetchWithdrawals();
  }, []);

  const fetchWithdrawals = async () => {
    const res = await fetch('/api/admin/withdrawals');
    const data = await res.json();
    setWithdrawals(data);
  };

  const fetchStats = async () => {
    const res = await fetch('/api/admin/stats');
    const data = await res.json();
    setStats(data);
    setLoading(false);
  };

  const fetchPendingSellers = async () => {
    const res = await fetch('/api/admin/pending-sellers');
    const data = await res.json();
    setPendingSellers(data);
  };

  const fetchVerificationRequests = async () => {
    const res = await fetch('/api/admin/verification-requests');
    const data = await res.json();
    setVerificationRequests(data);
  };

  const fetchDisputes = async () => {
    const res = await fetch('/api/admin/disputes');
    const data = await res.json();
    setDisputes(data);
  };

  const fetchTickets = async () => {
    const res = await fetch('/api/admin/support/tickets');
    const data = await res.json();
    setTickets(data);
  };

  const fetchTicketDetails = async (ticketId: number) => {
    const res = await fetch(`/api/support/ticket-details/${ticketId}`);
    const data = await res.json();
    setSelectedTicket(data.ticket);
    setTicketMessages(data.messages);
  };

  const handleVerify = async (userId: number, status: 'active' | 'rejected') => {
    try {
      const res = await fetch('/api/admin/verify-seller', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, status })
      });
      if (res.ok) {
        fetchPendingSellers();
        fetchStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResolveDispute = async (disputeId: number, resolution: string) => {
    try {
      const res = await fetch('/api/admin/resolve-dispute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ disputeId, resolution })
      });
      if (res.ok) {
        fetchDisputes();
        fetchStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminReply.trim() || !selectedTicket) return;

    try {
      const res = await fetch(`/api/support/tickets/${selectedTicket.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: 0,
          message: adminReply,
          isAdmin: true
        })
      });
      if (res.ok) {
        setAdminReply('');
        fetchTicketDetails(selectedTicket.id);
        fetchTickets();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateTicket = async (ticketId: number, status: string, priority: string) => {
    try {
      const res = await fetch(`/api/admin/support/tickets/${ticketId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, priority })
      });
      if (res.ok) {
        fetchTickets();
        if (selectedTicket?.id === ticketId) {
          fetchTicketDetails(ticketId);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApproveVerification = async (requestId: number) => {
    try {
      const res = await fetch(`/api/admin/verification-requests/${requestId}/approve`, {
        method: 'POST'
      });
      if (res.ok) {
        fetchVerificationRequests();
        fetchStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRejectVerification = async (requestId: number, notes: string) => {
    try {
      const res = await fetch(`/api/admin/verification-requests/${requestId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes })
      });
      if (res.ok) {
        fetchVerificationRequests();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleProcessWithdrawal = async (id: number, status: string) => {
    try {
      const res = await fetch(`/api/admin/withdrawals/${id}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchWithdrawals();
        fetchStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="w-8 h-8 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 font-sans">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-4xl font-light tracking-tighter">Admin Portal</h2>
        <div className="flex bg-zinc-100 p-1 rounded-xl overflow-x-auto">
          <button 
            onClick={() => setActiveTab('stats')}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'stats' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
          >
            Statistics
          </button>
          <button 
            onClick={() => setActiveTab('verification')}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'verification' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
          >
            Verification ({pendingSellers.length + verificationRequests.length})
          </button>
          <button 
            onClick={() => setActiveTab('disputes')}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'disputes' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
          >
            Disputes ({disputes.length})
          </button>
          <button 
            onClick={() => setActiveTab('support')}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'support' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
          >
            Support ({tickets.filter(t => t.status === 'open').length})
          </button>
          <button 
            onClick={() => setActiveTab('withdrawals')}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${activeTab === 'withdrawals' ? 'bg-white shadow-sm text-zinc-900' : 'text-zinc-500 hover:text-zinc-700'}`}
          >
            Withdrawals ({withdrawals.filter(w => w.status === 'pending').length})
          </button>
        </div>
      </div>

      {activeTab === 'stats' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-8 rounded-[32px] border border-zinc-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-xs uppercase tracking-widest text-zinc-400 font-bold">Total Users</span>
            </div>
            <p className="text-4xl font-light tracking-tight text-zinc-900">{stats.totalUsers.toLocaleString()}</p>
          </div>
          <div className="bg-white p-8 rounded-[32px] border border-zinc-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <DollarSign className="w-5 h-5" />
              </div>
              <span className="text-xs uppercase tracking-widest text-zinc-400 font-bold">Escrow Volume</span>
            </div>
            <p className="text-4xl font-light tracking-tight text-zinc-900">${stats.escrowVolume.toLocaleString()}</p>
          </div>
          <div className="bg-white p-8 rounded-[32px] border border-zinc-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <Shield className="w-5 h-5" />
              </div>
              <span className="text-xs uppercase tracking-widest text-zinc-400 font-bold">Platform Fees</span>
            </div>
            <p className="text-4xl font-light tracking-tight text-zinc-900">${stats.platformFees.toLocaleString()}</p>
          </div>
          <div className="bg-white p-8 rounded-[32px] border border-zinc-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-500">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <span className="text-xs uppercase tracking-widest text-zinc-400 font-bold">Open Disputes</span>
            </div>
            <p className="text-4xl font-light tracking-tight text-zinc-900">{stats.openDisputes}</p>
          </div>
        </div>
      )}

      {activeTab === 'verification' && (
        <div className="space-y-12">
          {/* Seller Onboarding Verification */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold px-4">Seller Onboarding ({pendingSellers.length})</h3>
            {pendingSellers.length === 0 ? (
              <div className="bg-white p-12 rounded-[40px] border border-zinc-100 text-center space-y-4">
                <p className="text-zinc-500">No pending seller verifications.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {pendingSellers.map((seller) => (
                  <div key={seller.id} className="bg-white p-8 rounded-[40px] border border-zinc-100 shadow-sm flex flex-col md:flex-row gap-8 items-start">
                    <div className="w-24 h-24 bg-zinc-100 rounded-3xl overflow-hidden shrink-0">
                      {seller.avatar_url ? (
                        <img src={seller.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-400">
                          <Users className="w-8 h-8" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-4">
                      <div>
                        <h3 className="text-2xl font-semibold">{seller.name}</h3>
                        <p className="text-zinc-500">{seller.email} • {seller.location}</p>
                      </div>
                      <div className="p-4 bg-zinc-50 rounded-2xl text-sm text-zinc-600 italic">
                        "{seller.bio}"
                      </div>
                    </div>
                    <div className="flex flex-col gap-3 shrink-0">
                      <button 
                        onClick={() => handleVerify(seller.id, 'active')}
                        className="px-8 py-3 bg-emerald-600 text-white rounded-2xl font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20"
                      >
                        Approve Seller
                      </button>
                      <button 
                        onClick={() => handleVerify(seller.id, 'rejected')}
                        className="px-8 py-3 bg-white border border-rose-100 text-rose-500 rounded-2xl font-semibold hover:bg-rose-50 transition-all"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Trust & Credibility Requests */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold px-4">Credibility Requests ({verificationRequests.length})</h3>
            {verificationRequests.length === 0 ? (
              <div className="bg-white p-12 rounded-[40px] border border-zinc-100 text-center space-y-4">
                <p className="text-zinc-500">No pending credibility requests.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {verificationRequests.map((request) => (
                  <div key={request.id} className="bg-white p-8 rounded-[40px] border border-zinc-100 shadow-sm flex flex-col md:flex-row gap-8 items-start">
                    <div className="flex-1 space-y-4">
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                          request.type === 'identity' ? 'bg-emerald-50 text-emerald-600' :
                          request.type === 'funds' ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-50 text-slate-600'
                        }`}>
                          {request.type} Verification
                        </span>
                        <span className="text-zinc-400 text-xs">User: {request.user_name} ({request.user_email})</span>
                      </div>
                      <div className="p-4 bg-zinc-50 rounded-2xl">
                        <p className="text-sm text-zinc-600 mb-4">{request.notes || 'No additional notes provided.'}</p>
                        <a 
                          href={request.document_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 text-emerald-600 font-bold text-[10px] uppercase tracking-widest hover:underline"
                        >
                          View Document <ChevronRight className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                    <div className="flex flex-col gap-3 shrink-0">
                      <button 
                        onClick={() => handleApproveVerification(request.id)}
                        className="px-8 py-3 bg-zinc-900 text-white rounded-2xl font-semibold hover:bg-zinc-800 transition-all shadow-lg"
                      >
                        Approve Request
                      </button>
                      <button 
                        onClick={() => handleRejectVerification(request.id, 'Insufficient documentation')}
                        className="px-8 py-3 bg-white border border-rose-100 text-rose-500 rounded-2xl font-semibold hover:bg-rose-50 transition-all"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'disputes' && (
        <div className="space-y-6">
          {disputes.length === 0 ? (
            <div className="bg-white p-12 rounded-[40px] border border-zinc-100 text-center space-y-4">
              <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto text-zinc-300">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <p className="text-zinc-500">No open disputes at the moment.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {disputes.map((dispute) => (
                <div key={dispute.id} className="bg-white p-8 rounded-[40px] border border-zinc-100 shadow-sm space-y-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-3 py-1 bg-rose-50 text-rose-600 text-[10px] font-bold uppercase tracking-widest rounded-full">Open Dispute</span>
                        <span className="text-zinc-400 text-xs">ID: #{dispute.id}</span>
                      </div>
                      <h3 className="text-2xl font-semibold">Dispute on {dispute.milestone_title || 'Order'}</h3>
                      <p className="text-zinc-500">Initiated by {dispute.initiator_name} • Amount: ${dispute.milestone_amount || dispute.order_amount}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-zinc-400 uppercase tracking-widest font-bold mb-1">Created At</p>
                      <p className="font-mono text-sm">{new Date(dispute.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="p-6 bg-zinc-50 rounded-3xl">
                    <p className="text-zinc-600 leading-relaxed">
                      <span className="font-bold text-zinc-900">Reason:</span> {dispute.reason}
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={() => handleResolveDispute(dispute.id, 'Resolved in favor of seller')}
                      className="flex-1 px-8 py-4 bg-zinc-900 text-white rounded-2xl font-semibold hover:bg-zinc-800 transition-all"
                    >
                      Release to Seller
                    </button>
                    <button 
                      onClick={() => handleResolveDispute(dispute.id, 'Resolved in favor of finder')}
                      className="flex-1 px-8 py-4 bg-white border border-zinc-200 text-zinc-900 rounded-2xl font-semibold hover:bg-zinc-50 transition-all"
                    >
                      Refund to Finder
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Ticket List */}
          <div className="lg:col-span-1 space-y-4">
            <h3 className="text-xl font-semibold mb-4">Support Tickets</h3>
            {tickets.length === 0 ? (
              <p className="text-zinc-500 bg-zinc-50 p-8 rounded-3xl text-center">No tickets found.</p>
            ) : (
              tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  onClick={() => fetchTicketDetails(ticket.id)}
                  className={`w-full text-left p-6 rounded-3xl border transition-all ${
                    selectedTicket?.id === ticket.id 
                      ? 'bg-emerald-50 border-emerald-200 shadow-sm' 
                      : 'bg-white border-zinc-100 hover:border-zinc-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      ticket.status === 'open' ? 'text-emerald-600 bg-emerald-100' :
                      ticket.status === 'in_progress' ? 'text-amber-600 bg-amber-100' : 'text-zinc-500 bg-zinc-100'
                    }`}>
                      {ticket.status}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono">#{ticket.id}</span>
                  </div>
                  <h4 className="font-semibold text-zinc-900 mb-1 truncate">{ticket.subject}</h4>
                  <p className="text-xs text-zinc-500 mb-3 truncate">{ticket.message}</p>
                  <div className="flex items-center justify-between text-[10px] text-zinc-400">
                    <span>{ticket.user_name}</span>
                    <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Ticket Details */}
          <div className="lg:col-span-2">
            {selectedTicket ? (
              <div className="bg-white border border-zinc-100 rounded-[40px] shadow-sm overflow-hidden flex flex-col h-[700px]">
                <div className="p-6 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-semibold text-zinc-900">{selectedTicket.subject}</h3>
                    <p className="text-sm text-zinc-500">User: {selectedTicket.user_name} ({selectedTicket.user_email})</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      value={selectedTicket.status}
                      onChange={(e) => handleUpdateTicket(selectedTicket.id, e.target.value, selectedTicket.priority)}
                      className="bg-white border border-zinc-200 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-emerald-500"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                    <select
                      value={selectedTicket.priority}
                      onChange={(e) => handleUpdateTicket(selectedTicket.id, selectedTicket.status, e.target.value)}
                      className="bg-white border border-zinc-200 rounded-xl px-3 py-1.5 text-xs font-semibold focus:outline-none focus:border-emerald-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                  {/* Original Message */}
                  <div className="flex gap-4">
                    <div className="w-10 h-10 bg-zinc-100 rounded-2xl flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-zinc-400" />
                    </div>
                    <div className="flex-1">
                      <div className="bg-zinc-50 p-5 rounded-3xl border border-zinc-100">
                        <p className="text-sm text-zinc-700 leading-relaxed">{selectedTicket.message}</p>
                      </div>
                      <p className="text-[10px] text-zinc-400 mt-2 ml-2">{new Date(selectedTicket.created_at).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Messages */}
                  {ticketMessages.map((msg) => (
                    <div key={msg.id} className={`flex gap-4 ${msg.is_admin ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        msg.is_admin ? 'bg-emerald-600' : 'bg-zinc-100'
                      }`}>
                        {msg.is_admin ? <Shield className="w-5 h-5 text-white" /> : <User className="w-5 h-5 text-zinc-400" />}
                      </div>
                      <div className={`flex-1 ${msg.is_admin ? 'text-right' : ''}`}>
                        <div className={`p-5 rounded-3xl border ${
                          msg.is_admin 
                            ? 'bg-emerald-50 border-emerald-100 text-emerald-900' 
                            : 'bg-zinc-50 border-zinc-100 text-zinc-700'
                        }`}>
                          <p className="text-sm leading-relaxed">{msg.message}</p>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-2 px-2">{new Date(msg.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAdminReply} className="p-6 bg-zinc-50 border-t border-zinc-100">
                  <div className="relative">
                    <textarea
                      value={adminReply}
                      onChange={(e) => setAdminReply(e.target.value)}
                      placeholder="Type your response..."
                      rows={1}
                      className="w-full bg-white border border-zinc-200 rounded-2xl py-4 pl-6 pr-16 focus:outline-none focus:border-emerald-500 transition-all resize-none"
                    />
                    <button
                      type="submit"
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-all"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="bg-white border border-zinc-100 rounded-[40px] flex flex-col items-center justify-center h-[700px] text-center p-12">
                <div className="w-20 h-20 bg-zinc-50 rounded-full flex items-center justify-center text-zinc-200 mb-6">
                  <LifeBuoy className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-semibold text-zinc-900 mb-2">Select a Ticket</h3>
                <p className="text-zinc-500 max-w-xs">Choose a support ticket from the list to view details and respond to the user.</p>
              </div>
            )}
          </div>
        </div>
      )}
      {activeTab === 'withdrawals' && (
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-light tracking-tight">Withdrawal Requests</h3>
            <div className="flex gap-4">
              <span className="px-4 py-1.5 bg-amber-50 text-amber-600 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-100">
                {withdrawals.filter(w => w.status === 'pending').length} Pending
              </span>
            </div>
          </div>

          <div className="bg-white border border-zinc-100 rounded-[40px] overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-100">
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-zinc-400">User</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Amount</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Method</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Details</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Status</th>
                  <th className="px-8 py-6 text-[10px] font-bold uppercase tracking-widest text-zinc-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {withdrawals.length > 0 ? withdrawals.map((w) => (
                  <tr key={w.id} className="border-b border-zinc-50 last:border-0 hover:bg-zinc-50/50 transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-400 overflow-hidden">
                          {w.user_avatar ? <img src={w.user_avatar} alt="" className="w-full h-full object-cover" /> : <User className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-zinc-900">{w.user_name}</p>
                          <p className="text-[10px] text-zinc-400 uppercase tracking-widest">{new Date(w.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-lg font-display text-zinc-900">${w.amount.toFixed(2)}</span>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1 bg-zinc-100 rounded-full text-[10px] font-bold uppercase tracking-widest text-zinc-600">
                        {w.method}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-xs text-zinc-500 font-light italic font-serif max-w-xs truncate">{w.details}</p>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${
                        w.status === 'completed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                        w.status === 'rejected' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                        'bg-amber-50 text-amber-600 border-amber-100'
                      }`}>
                        {w.status}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      {w.status === 'pending' && (
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleProcessWithdrawal(w.id, 'completed')}
                            className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/10"
                          >
                            Approve
                          </button>
                          <button 
                            onClick={() => handleProcessWithdrawal(w.id, 'rejected')}
                            className="px-4 py-2 bg-white border border-rose-200 text-rose-600 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-rose-50 transition-all"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="px-8 py-20 text-center">
                      <p className="text-zinc-400 italic font-serif">No withdrawal requests found.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPortal;
