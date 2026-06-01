import React from 'react';

const Terms = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-zinc-900 mb-8">Terms of Service</h1>
      <div className="prose prose-zinc max-w-none space-y-6 text-zinc-600">
        <section>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">1. Acceptance of Terms</h2>
          <p>By using Amore, you agree to these terms. You must be at least 14 years old to use this platform.</p>
        </section>
        <section>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">2. Marketplace Fees</h2>
          <p>Amore charges a 20% escrow fee on all transactions. This fee is deducted from the service provider's earnings.</p>
        </section>
        <section>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">3. User Conduct</h2>
          <p>Users must treat each other with respect. Harassment, illegal activities, and sharing of personal contact info before a contract is started are strictly prohibited.</p>
        </section>
      </div>
    </div>
  );
};

export default Terms;
