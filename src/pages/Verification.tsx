import React from 'react';
import { VerificationPortal } from '../components/VerificationPortal';
import { useAuth } from '../App';
import { motion } from 'motion/react';

const Verification: React.FC = () => {
  const { user, refreshUser } = useAuth();

  if (!user) return null;

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 bg-slate-50">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="max-w-7xl mx-auto"
      >
        <VerificationPortal user={user} onUpdate={refreshUser} />
      </motion.div>
    </div>
  );
};

export default Verification;
