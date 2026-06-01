import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Landing from './pages/Landing';
import Marketplace from './pages/Marketplace';
import Lounge from './pages/Lounge';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import ChatList from './pages/ChatList';
import Profile from './pages/Profile';
import GigDetail from './pages/GigDetail';
import Onboarding from './pages/Onboarding';
import Auth from './pages/Auth';
import AdminPortal from './pages/AdminPortal';
import Payment from './pages/Payment';
import Safety from './pages/Safety';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Membership from './pages/Membership';
import Support from './pages/Support';
import Verification from './pages/Verification';
import GigManagement from './pages/GigManagement';
import Test from './pages/Test';

import { SocketProvider } from './contexts/SocketContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { LuxuryBackground } from './components/LuxuryBackground';

const AuthContext = React.createContext<{
  user: any;
  handleLogin: (userData: any) => void;
  handleLogout: () => void;
  refreshUser: () => Promise<void>;
} | null>(null);

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('amore_user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.error('Failed to parse saved user from localStorage:', e);
      localStorage.removeItem('amore_user');
    } finally {
      setIsAuthReady(true);
    }
  }, []);

  const handleLogin = (userData: any) => {
    setUser(userData);
    localStorage.setItem('amore_user', JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('amore_user');
  };

  const refreshUser = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/users/${user.id}`);
      const data = await res.json();
      handleLogin(data);
    } catch (e) {
      console.error(e);
    }
  };

  if (!isAuthReady) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-zinc-950 text-white font-sans z-[9999]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-rose-500/10 border-t-rose-500 animate-spin" />
          <p className="text-sm font-medium tracking-wider text-rose-500/80 uppercase">Loading Amore...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, handleLogin, handleLogout, refreshUser }}>
      <NotificationProvider>
        <SocketProvider user={user}>
          <Router>
            <LuxuryBackground />
            <div className="min-h-screen font-sans text-white relative">
              <Navbar user={user} onLogout={handleLogout} />
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/dashboard" element={user ? <Dashboard user={user} /> : <Navigate to="/auth" />} />
                <Route path="/marketplace" element={<Marketplace user={user} />} />
                <Route path="/lounge" element={<Lounge user={user} />} />
                <Route path="/chat/:otherId" element={user ? <Chat user={user} /> : <Navigate to="/auth" />} />
                <Route path="/chat/list" element={user ? <ChatList user={user} /> : <Navigate to="/auth" />} />
                <Route path="/profile/:id" element={<Profile currentUser={user} />} />
                <Route path="/gig/:id" element={<GigDetail user={user} />} />
                <Route path="/onboarding" element={<Onboarding onComplete={handleLogin} />} />
                <Route path="/auth" element={<Auth onLogin={handleLogin} />} />
                <Route path="/admin" element={user?.role === 'admin' ? <AdminPortal /> : <Navigate to="/" />} />
                <Route path="/payment" element={user ? <Payment user={user} /> : <Navigate to="/auth" />} />
                <Route path="/safety" element={<Safety />} />
                <Route path="/support" element={user ? <Support /> : <Navigate to="/auth" />} />
                <Route path="/verification" element={user ? <Verification /> : <Navigate to="/auth" />} />
                <Route path="/manage-gigs" element={user ? <GigManagement currentUser={user} /> : <Navigate to="/auth" />} />
                <Route path="/membership" element={user ? <Membership user={user} onUpdate={refreshUser} /> : <Navigate to="/auth" />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/test" element={<Test />} />
              </Routes>
              <Footer />
            </div>
          </Router>
        </SocketProvider>
      </NotificationProvider>
    </AuthContext.Provider>
  );
}
