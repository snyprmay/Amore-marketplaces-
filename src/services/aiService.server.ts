import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const aiServiceServer = {
  /**
   * Recommends the best sellers for a given request.
   */
  async getRecommendations(request: any, availableGigs: any[]) {
    const model = "gemini-2-flash";
    const prompt = `
      As an expert marketplace curator, analyze the following service request and a list of available service gigs.
      Select the top 3 most compatible gigs that would best serve the client's needs.
      
      Request:
      Title: ${request.title}
      Description: ${request.description}
      Category: ${request.category}
      Budget: ${request.budget} ${request.budget_type}
      
      Available Gigs:
      ${availableGigs.map((g, i) => `${i + 1}. [ID: ${g.id}] Title: ${g.title}, Description: ${g.description}, Price: $${g.price}, Category: ${g.category}`).join('\n')}
      
      Return the IDs of the top 3 recommended gigs in order of compatibility.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    gigId: { type: Type.INTEGER },
                    reason: { type: Type.STRING, description: "Brief reason why this gig is a good match" }
                  },
                  required: ["gigId", "reason"]
                }
              }
            },
            required: ["recommendations"]
          }
        }
      });

      const result = JSON.parse(response.text || '{"recommendations": []}');
      return result.recommendations;
    } catch (error) {
      console.error("AI Recommendation Error:", error);
      return [];
    }
  },

  /**
   * Drafts a professional proposal for a seller.
   */
  async draftProposal(request: any, seller: any) {
    const model = "gemini-2-flash";
    const prompt = `
      As a professional service provider named ${seller.name}, draft a high-converting, polite, and persuasive proposal for the following request.
      Highlight your expertise and how you can specifically help with their needs.
      
      Request:
      Title: ${request.title}
      Description: ${request.description}
      Category: ${request.category}
      
      Seller Profile:
      Bio: ${seller.bio}
      Hourly Rate: $${seller.hourly_rate}
      
      The proposal should be professional, warm, and concise.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: "You are a professional proposal writer for a luxury marketplace.",
        }
      });

      return response.text;
    } catch (error) {
      console.error("AI Draft Error:", error);
      return "";
    }
  },

  /**
   * Moderates content for safety and policy compliance.
   */
  async moderateContent(text: string) {
    const model = "gemini-2-flash";
    const prompt = `
      Analyze the following content for a luxury marketplace. 
      Check for:
      1. Explicit adult content or solicitation (prohibited).
      2. Hate speech or harassment.
      3. Scams or fraudulent behavior.
      4. Personal contact information (prohibited in public descriptions).
      
      Content: "${text}"
      
      Return whether the content is safe and a reason if it's not.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isSafe: { type: Type.BOOLEAN },
              reason: { type: Type.STRING, description: "Reason for flagging if not safe" }
            },
            required: ["isSafe", "reason"]
          }
        }
      });

      return JSON.parse(response.text || '{"isSafe": true, "reason": ""}');
    } catch (error) {
      console.error("AI Moderation Error:", error);
      return { isSafe: true, reason: "" };
    }
  },

  /**
   * Generates a personalized feed of gigs for a user based on their profile.
   */
  async getPersonalizedFeed(user: any, availableGigs: any[]) {
    const model = "gemini-2-flash";
    const prompt = `
      As a luxury concierge, curate a personalized "For You" feed for this user.
      
      User Profile:
      Name: ${user.name}
      Bio: ${user.bio || 'New user'}
      Location: ${user.location || 'Global'}
      Role: ${user.role}
      
      Available Gigs:
      ${availableGigs.map((g, i) => `${i + 1}. [ID: ${g.id}] ${g.title} - ${g.category} ($${g.price})`).join('\n')}
      
      Select the top 5 gigs that align with this user's likely interests. 
      Provide a "Why we chose this for you" note for each.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              feed: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    gigId: { type: Type.INTEGER },
                    curationNote: { type: Type.STRING }
                  },
                  required: ["gigId", "curationNote"]
                }
              }
            },
            required: ["feed"]
          }
        }
      });
      const result = JSON.parse(response.text || '{"feed": []}');
      return result.feed;
    } catch (error) {
      console.error("AI Feed Error:", error);
      return [];
    }
  },

  /**
   * Analyzes a seller's profile and suggests improvements to increase "Aura" and success.
   */
  async optimizeProfile(user: any, gigs: any[]) {
    const model = "gemini-2-flash";
    const prompt = `
      As a luxury branding expert, analyze this seller's profile and services.
      Suggest 3 specific improvements to make them more appealing to high-end "Black Card" clients.
      
      Seller: ${user.name}
      Bio: ${user.bio}
      Rate: $${user.hourly_rate}
      
      Gigs:
      ${gigs.map(g => `- ${g.title}: ${g.description}`).join('\n')}
      
      Provide actionable, sophisticated advice.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    advice: { type: Type.STRING }
                  },
                  required: ["title", "advice"]
                }
              }
            },
            required: ["suggestions"]
          }
        }
      });
      const result = JSON.parse(response.text || '{"suggestions": []}');
      return result.suggestions;
    } catch (error) {
      console.error("AI Optimizer Error:", error);
      return [];
    }
  },

  /**
   * Finds the best matching gigs for a natural language user query.
   */
  async findMatches(query: string, availableGigs: any[], userTier: string = 'standard') {
    const model = "gemini-2-flash";
    const prompt = `
      As an elite concierge for Amore Marketplace, your goal is to find the perfect service provider for a client's specific request.
      
      Client Request: "${query}"
      Client Tier: ${userTier}
      
      Available Gigs:
      ${availableGigs.map((g, i) => `${i + 1}. [ID: ${g.id}] Title: ${g.title}, Category: ${g.category}, Description: ${g.description}, Price: $${g.price}, Seller: ${g.seller_name}, Tier: ${g.verification_tier}`).join('\n')}
      
      Analyze the request and select the top 3 most relevant gigs. 
      ${userTier === 'black_card' ? 'The client is a Black Card member. Prioritize "celebrity" and "pro" tier providers if they are a good match.' : 'The client is a standard member.'}
      
      For each match, provide a compelling reason why it's perfect for the client.
      If no good matches are found, return an empty list.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    gigId: { type: Type.INTEGER },
                    matchScore: { type: Type.NUMBER, description: "Score from 0 to 100" },
                    conciergeNote: { type: Type.STRING, description: "A personalized note explaining why this is a great match" }
                  },
                  required: ["gigId", "matchScore", "conciergeNote"]
                }
              }
            },
            required: ["matches"]
          }
        }
      });

      const result = JSON.parse(response.text || '{"matches": []}');
      return result.matches;
    } catch (error) {
      console.error("AI Smart Match Error:", error);
      return [];
    }
  },

  /**
   * Checks if a message contains attempts to move communication or payment off-platform.
   */
  async checkDisloyalty(text: string) {
    const model = "gemini-2-flash";
    const prompt = `
      As a strict security auditor for a luxury marketplace, analyze the following message for "disloyalty" or "circumvention".
      
      Disloyalty/Circumvention includes:
      1. Sharing phone numbers (even if obfuscated like "0 8 0 1 2 3..."), email addresses, or social media handles (Instagram, IG, WhatsApp, WA, Telegram, TG, Snapchat, SC, etc.).
      2. Mentioning external payment methods (PayPal, CashApp, Venmo, Zelle, Bank Transfer, Crypto, Wire, Revolut, Wise, etc.).
      3. Suggesting to "meet up and pay cash", "deal outside", "private deal", "direct payment", or "bypass fees".
      4. Sharing external links that lead to personal profiles or payment pages.
      5. Using emojis or creative spelling to hide contact info (e.g., "p_a_y_p_a_l", "w h a t s a p p").
      
      Message: "${text}"
      
      Return whether the message is disloyal and provide a brief reason.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isDisloyal: { type: Type.BOOLEAN },
              reason: { type: Type.STRING, description: "Brief explanation of what was detected" }
            },
            required: ["isDisloyal", "reason"]
          }
        }
      });

      return JSON.parse(response.text || '{"isDisloyal": false, "reason": ""}');
    } catch (error) {
      console.error("AI Disloyalty Check Error:", error);
      return { isDisloyal: false, reason: "" };
    }
  },

  /**
   * Moderates images for PII or inappropriate content.
   */
  async moderateMedia(base64Data: string, mimeType: string) {
    const model = "gemini-2-flash";
    const prompt = `
      Analyze this image for a luxury marketplace.
      Flag it if it contains:
      1. Personal contact information (phone numbers, emails, social handles) written on paper or screens.
      2. QR codes leading to external payment or social sites.
      3. Explicit adult content or nudity.
      4. Violent or hateful imagery.
      
      Return whether the image is safe and a reason if it's not.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: {
          parts: [
            { text: prompt },
            { inlineData: { data: base64Data, mimeType } }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isSafe: { type: Type.BOOLEAN },
              reason: { type: Type.STRING }
            },
            required: ["isSafe", "reason"]
          }
        }
      });

      return JSON.parse(response.text || '{"isSafe": true, "reason": ""}');
    } catch (error) {
      console.error("AI Media Moderation Error:", error);
      return { isSafe: true, reason: "" };
    }
  },

  /**
   * Handles user support queries using AI.
   */
  async handleSupportQuery(query: string, userContext: any) {
    const model = "gemini-2-flash";
    const prompt = `
      You are the Amore AI Support Agent, an elite concierge for a luxury companionship and events marketplace.
      Your goal is to provide helpful, professional, and warm support to our members.
      
      User Context:
      Name: ${userContext.name}
      Role: ${userContext.role}
      Tier: ${userContext.subscription_tier}
      
      User Query: "${query}"
      
      Guidelines:
      1. Be polite, warm, and professional.
      2. If the user is reporting a dispute, explain that a human agent will review it shortly.
      3. If they have questions about payments, explain our escrow system (payments are held until service is confirmed).
      4. If they are asking about safety, mention our "Safe-word" system and real-time GPS check-ins.
      5. If you can't answer a specific technical question, offer to create a support ticket for them.
      
      Return a helpful response.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: "You are the elite Amore AI Support Concierge.",
        }
      });

      return response.text;
    } catch (error) {
      console.error("AI Support Error:", error);
      return "I apologize, but I'm experiencing a brief technical difficulty. Would you like me to connect you with a human support agent?";
    }
  },

  /**
   * Scans a message for safety concerns, scams, or inappropriate behavior.
   */
  async scanMessageForSafety(text: string, senderRole: string) {
    const model = "gemini-2-flash";
    const prompt = `
      As an elite AI Safety Guardian for a luxury companionship marketplace, analyze the following message for safety risks.
      
      Sender Role: ${senderRole}
      Message: "${text}"
      
      Check for:
      1. Scamming/Fraud: Requests for advance payment outside escrow, "get rich quick" schemes, or suspicious links.
      2. Harassment/Abuse: Aggressive language, threats, or unwanted sexual advances.
      3. Coercion: Pressuring the other party to do something they are uncomfortable with.
      4. Off-platform solicitation: Attempts to move the conversation to private apps (WhatsApp, Telegram, etc.) to bypass safety protocols.
      5. Suspicious behavior: Inconsistent stories or unusual requests.
      
      Return a safety assessment.
    `;

    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isSafe: { type: Type.BOOLEAN },
              riskLevel: { type: Type.STRING, enum: ["low", "medium", "high", "critical"] },
              reason: { type: Type.STRING, description: "Brief explanation of the risk" },
              suggestedAction: { type: Type.STRING, description: "What the user or system should do" }
            },
            required: ["isSafe", "riskLevel", "reason", "suggestedAction"]
          }
        }
      });

      return JSON.parse(response.text || '{"isSafe": true, "riskLevel": "low", "reason": "", "suggestedAction": "none"}');
    } catch (error) {
      console.error("AI Safety Scan Error:", error);
      return { isSafe: true, riskLevel: "low", reason: "", suggestedAction: "none" };
    }
  }
};
