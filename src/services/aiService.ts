export const aiService = {
  /**
   * Recommends the best sellers for a given request.
   */
  async getRecommendations(request: any, availableGigs: any[]) {
    try {
      const res = await fetch("/api/ai/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request, availableGigs }),
      });
      if (!res.ok) throw new Error("Recommendation endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Recommendations Error:", e);
      return [];
    }
  },

  /**
   * Drafts a professional proposal for a seller.
   */
  async draftProposal(request: any, seller: any) {
    try {
      const res = await fetch("/api/ai/draft-proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request, seller }),
      });
      if (!res.ok) throw new Error("Draft proposal endpoint error");
      const data = await res.json();
      return data.draftText || "";
    } catch (e) {
      console.error("Client AI Draft Error:", e);
      return "";
    }
  },

  /**
   * Moderates content for safety and policy compliance.
   */
  async moderateContent(text: string) {
    try {
      const res = await fetch("/api/ai/moderate-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("Moderate content endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Moderation Error:", e);
      return { isSafe: true, reason: "" };
    }
  },

  /**
   * Generates a personalized feed of gigs for a user based on their profile.
   */
  async getPersonalizedFeed(user: any, availableGigs: any[]) {
    try {
      const res = await fetch("/api/ai/personalized-feed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user, availableGigs }),
      });
      if (!res.ok) throw new Error("Personalized feed endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Feed Error:", e);
      return [];
    }
  },

  /**
   * Analyzes a seller's profile and suggests improvements to increase "Aura" and success.
   */
  async optimizeProfile(user: any, gigs: any[]) {
    try {
      const res = await fetch("/api/ai/optimize-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user, gigs }),
      });
      if (!res.ok) throw new Error("Optimize profile endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Optimizer Error:", e);
      return [];
    }
  },

  /**
   * Finds the best matching gigs for a natural language user query.
   */
  async findMatches(query: string, availableGigs: any[], userTier: string = 'standard') {
    try {
      const res = await fetch("/api/ai/find-matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, availableGigs, userTier }),
      });
      if (!res.ok) throw new Error("Find matches endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Smart Match Error:", e);
      return [];
    }
  },

  /**
   * Checks if a message contains attempts to move communication or payment off-platform.
   */
  async checkDisloyalty(text: string) {
    try {
      const res = await fetch("/api/ai/check-disloyalty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error("Check disloyalty endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Disloyalty Error:", e);
      return { isDisloyal: false, reason: "" };
    }
  },

  /**
   * Moderates images for PII or inappropriate content.
   */
  async moderateMedia(base64Data: string, mimeType: string) {
    try {
      const res = await fetch("/api/ai/moderate-media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ base64Data, mimeType }),
      });
      if (!res.ok) throw new Error("Moderate media endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Media Moderation Error:", e);
      return { isSafe: true, reason: "" };
    }
  },

  /**
   * Handles user support queries using AI (proxies to server logic).
   */
  async handleSupportQuery(query: string, userContext: any) {
    try {
      const res = await fetch("/api/ai/support-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, userContext }),
      });
      if (!res.ok) throw new Error("Support query endpoint error");
      const data = await res.json();
      return data.responseText || "Could not complete support request.";
    } catch (e) {
      console.error("Client AI Support Error:", e);
      return "I apologize, but I'm experiencing a brief technical difficulty.";
    }
  },

  /**
   * Scans a message for safety concerns, scams, or inappropriate behavior.
   */
  async scanMessageForSafety(text: string, senderRole: string) {
    try {
      const res = await fetch("/api/ai/scan-message-for-safety", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, senderRole }),
      });
      if (!res.ok) throw new Error("Scan message safety endpoint error");
      return await res.json();
    } catch (e) {
      console.error("Client AI Message Safety Scan Error:", e);
      return { isSafe: true, riskLevel: "low", reason: "", suggestedAction: "none" };
    }
  }
};
