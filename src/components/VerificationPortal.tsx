import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, CheckCircle, XCircle, Upload, Camera, FileText, DollarSign, AlertTriangle, Info } from 'lucide-react';

interface VerificationPortalProps {
  user: any;
  onUpdate: () => void;
}

export const VerificationPortal: React.FC<VerificationPortalProps> = ({ user, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'identity' | 'funds' | 'social'>('identity');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [trustData, setTrustData] = useState<any>(null);

  useEffect(() => {
    fetchTrustData();
  }, [user.id]);

  const fetchTrustData = async () => {
    try {
      const res = await fetch(`/api/trust/score/${user.id}`);
      const data = await res.json();
      setTrustData(data);
    } catch (error) {
      console.error("Failed to fetch trust data:", error);
    }
  };

  const handleUpload = async (type: string) => {
    setIsUploading(true);
    // Simulate upload
    setTimeout(async () => {
      try {
        await fetch('/api/verification/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user.id,
            type,
            documentUrl: 'https://picsum.photos/seed/doc/800/600',
            notes: `User submitted ${type} verification`
          })
        });
        setUploadSuccess(true);
        setIsUploading(false);
        setTimeout(() => setUploadSuccess(false), 3000);
      } catch (error) {
        console.error("Upload failed:", error);
        setIsUploading(false);
      }
    }, 2000);
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'black': return 'text-black border-black bg-black/5';
      case 'gold': return 'text-amber-500 border-amber-500 bg-amber-50';
      case 'silver': return 'text-slate-400 border-slate-400 bg-slate-50';
      case 'basic': return 'text-emerald-500 border-emerald-500 bg-emerald-50';
      default: return 'text-gray-400 border-gray-400 bg-gray-50';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8" id="verification-portal">
      {/* Trust Score Header */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl p-8 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8"
      >
        <div className="space-y-2 text-center md:text-left">
          <h1 className="text-3xl font-serif italic text-slate-900">Credibility Sanctuary</h1>
          <p className="text-slate-500 max-w-md">Your Trust Score is the heartbeat of your reputation in the Amore ecosystem. Higher scores unlock elite tiers and exclusive opportunities.</p>
        </div>

        <div className="relative flex items-center justify-center">
          <div className="w-32 h-32 rounded-full border-4 border-slate-100 flex items-center justify-center">
            <div className="text-center">
              <span className="block text-4xl font-mono font-bold text-slate-900">{trustData?.user?.trust_score || 500}</span>
              <span className="text-[10px] uppercase tracking-widest text-slate-400 font-medium">Trust Score</span>
            </div>
          </div>
          <div className={`absolute -bottom-2 px-3 py-1 rounded-full border text-[10px] uppercase tracking-widest font-bold ${getLevelColor(trustData?.user?.verification_level || 'unverified')}`}>
            {trustData?.user?.verification_level || 'Unverified'}
          </div>
        </div>
      </motion.div>

      {/* Verification Tabs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <button 
          onClick={() => setActiveTab('identity')}
          className={`p-6 rounded-2xl border transition-all text-left space-y-4 ${activeTab === 'identity' ? 'border-slate-900 bg-slate-900 text-white shadow-lg' : 'border-slate-100 bg-white text-slate-600 hover:border-slate-200'}`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTab === 'identity' ? 'bg-white/10' : 'bg-slate-50'}`}>
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-medium">Biometric Identity</h3>
            <p className={`text-xs ${activeTab === 'identity' ? 'text-slate-400' : 'text-slate-500'}`}>Verify your real identity with a live selfie match.</p>
          </div>
          {trustData?.user?.identity_verified ? (
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-widest">
              <CheckCircle className="w-4 h-4" /> Verified
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
              <Info className="w-4 h-4" /> Required for Silver+
            </div>
          )}
        </button>

        <button 
          onClick={() => setActiveTab('funds')}
          className={`p-6 rounded-2xl border transition-all text-left space-y-4 ${activeTab === 'funds' ? 'border-slate-900 bg-slate-900 text-white shadow-lg' : 'border-slate-100 bg-white text-slate-600 hover:border-slate-200'}`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTab === 'funds' ? 'bg-white/10' : 'bg-slate-50'}`}>
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-medium">Proof of Funds</h3>
            <p className={`text-xs ${activeTab === 'funds' ? 'text-slate-400' : 'text-slate-500'}`}>Assure sellers of your financial capacity for high-end gigs.</p>
          </div>
          {trustData?.user?.proof_of_funds_verified ? (
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-widest">
              <CheckCircle className="w-4 h-4" /> Verified
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
              <Info className="w-4 h-4" /> Required for Gold+
            </div>
          )}
        </button>

        <button 
          onClick={() => setActiveTab('social')}
          className={`p-6 rounded-2xl border transition-all text-left space-y-4 ${activeTab === 'social' ? 'border-slate-900 bg-slate-900 text-white shadow-lg' : 'border-slate-100 bg-white text-slate-600 hover:border-slate-200'}`}
        >
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${activeTab === 'social' ? 'bg-white/10' : 'bg-slate-50'}`}>
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-medium">Social Presence</h3>
            <p className={`text-xs ${activeTab === 'social' ? 'text-slate-400' : 'text-slate-500'}`}>Connect your professional social profiles to boost trust.</p>
          </div>
          <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
            <Info className="w-4 h-4" /> Optional Boost
          </div>
        </button>
      </div>

      {/* Active Verification Flow */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm"
        >
          {activeTab === 'identity' && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold">1</div>
                <div>
                  <h2 className="text-xl font-medium">Identity Verification</h2>
                  <p className="text-slate-500 text-sm">Upload a valid government ID and perform a live selfie match.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8">
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center space-y-4 hover:border-slate-300 transition-colors cursor-pointer group">
                  <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-slate-100 transition-colors">
                    <Upload className="w-8 h-8 text-slate-400" />
                  </div>
                  <div className="text-center">
                    <p className="font-medium text-slate-700">Upload Government ID</p>
                    <p className="text-xs text-slate-400">Passport, Driver's License, or National ID</p>
                  </div>
                </div>

                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-12 flex flex-col items-center justify-center space-y-4 hover:border-slate-300 transition-colors cursor-pointer group">
                  <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-slate-100 transition-colors">
                    <Camera className="w-8 h-8 text-slate-400" />
                  </div>
                  <div className="text-center">
                    <p className="font-medium text-slate-700">Live Selfie Match</p>
                    <p className="text-xs text-slate-400">Requires camera access for biometric scan</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-4">
                <button 
                  disabled={isUploading || trustData?.user?.identity_verified}
                  onClick={() => handleUpload('identity')}
                  className="px-8 py-3 bg-slate-900 text-white rounded-full font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isUploading ? 'Processing...' : trustData?.user?.identity_verified ? 'Verified' : 'Submit for Review'}
                  {uploadSuccess && <CheckCircle className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'funds' && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold">1</div>
                <div>
                  <h2 className="text-xl font-medium">Proof of Funds</h2>
                  <p className="text-slate-500 text-sm">Provide documentation to verify your financial capacity for high-end transactions.</p>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 flex gap-4">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <p className="text-sm text-amber-800">Your privacy is our priority. Financial documents are encrypted and only visible to senior compliance officers. We do not store bank login credentials.</p>
              </div>

              <div className="space-y-4 py-4">
                <div className="p-4 border border-slate-100 rounded-xl flex items-center justify-between hover:border-slate-200 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <FileText className="w-5 h-5 text-slate-400" />
                    <div>
                      <p className="font-medium text-slate-700">Bank Statement</p>
                      <p className="text-xs text-slate-400">Last 3 months of activity</p>
                    </div>
                  </div>
                  <Upload className="w-4 h-4 text-slate-400" />
                </div>

                <div className="p-4 border border-slate-100 rounded-xl flex items-center justify-between hover:border-slate-200 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <FileText className="w-5 h-5 text-slate-400" />
                    <div>
                      <p className="font-medium text-slate-700">Proof of Assets</p>
                      <p className="text-xs text-slate-400">Investment portfolio or property deeds</p>
                    </div>
                  </div>
                  <Upload className="w-4 h-4 text-slate-400" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-4">
                <button 
                  disabled={isUploading || trustData?.user?.proof_of_funds_verified}
                  onClick={() => handleUpload('funds')}
                  className="px-8 py-3 bg-slate-900 text-white rounded-full font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isUploading ? 'Processing...' : trustData?.user?.proof_of_funds_verified ? 'Verified' : 'Submit for Review'}
                  {uploadSuccess && <CheckCircle className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'social' && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold">1</div>
                <div>
                  <h2 className="text-xl font-medium">Social Presence</h2>
                  <p className="text-slate-500 text-sm">Connect your professional social profiles to boost your trust score.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                <button className="p-4 border border-slate-100 rounded-xl flex items-center justify-between hover:border-slate-200 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-lg bg-blue-500 text-white flex items-center justify-center font-bold">in</div>
                    <p className="font-medium text-slate-700">LinkedIn</p>
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Connect</span>
                </button>

                <button className="p-4 border border-slate-100 rounded-xl flex items-center justify-between hover:border-slate-200 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 rounded-lg bg-pink-500 text-white flex items-center justify-center font-bold">ig</div>
                    <p className="font-medium text-slate-700">Instagram</p>
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Connect</span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-4">
                <button 
                  disabled={isUploading}
                  onClick={() => handleUpload('social')}
                  className="px-8 py-3 bg-slate-900 text-white rounded-full font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isUploading ? 'Processing...' : 'Submit for Review'}
                  {uploadSuccess && <CheckCircle className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Trust Events History */}
      <div className="bg-white rounded-2xl border border-slate-100 p-8 shadow-sm space-y-6">
        <h2 className="text-xl font-medium">Trust Journey</h2>
        <div className="space-y-4">
          {trustData?.events?.length > 0 ? (
            trustData.events.map((event: any) => (
              <div key={event.id} className="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-2 rounded-full ${event.change_amount > 0 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  <div>
                    <p className="text-sm font-medium text-slate-700">{event.reason}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest">{new Date(event.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <span className={`font-mono font-bold ${event.change_amount > 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {event.change_amount > 0 ? '+' : ''}{event.change_amount}
                </span>
              </div>
            ))
          ) : (
            <p className="text-slate-400 text-sm italic">Your trust journey is just beginning. Complete verifications to see events here.</p>
          )}
        </div>
      </div>
    </div>
  );
};
