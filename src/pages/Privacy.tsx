import React from 'react';

const Privacy = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-zinc-900 mb-8">Privacy Policy</h1>
      <div className="prose prose-zinc max-w-none space-y-6 text-zinc-600">
        <p>Your privacy is important to us. This policy explains how we collect, use, and protect your personal data.</p>
        <section>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">Data Collection</h2>
          <p>We collect information you provide during signup, including your name, age, and profile details.</p>
        </section>
        <section>
          <h2 className="text-xl font-bold text-zinc-900 mb-2">Data Usage</h2>
          <p>We use your data to facilitate companionship matches and ensure safety through age-gating.</p>
        </section>
      </div>
    </div>
  );
};

export default Privacy;
