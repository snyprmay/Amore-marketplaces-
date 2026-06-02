import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import Stripe from "stripe";
import { aiServiceServer as aiService } from "./src/services/aiService.server";

const db = new Database("amore.db");

let stripeClient: Stripe | null = null;
function getStripe() {
  if (!stripeClient) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      console.warn("STRIPE_SECRET_KEY is missing. Stripe features will be limited.");
      return null;
    }
    stripeClient = new Stripe(key);
  }
  return stripeClient;
}

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    username TEXT UNIQUE,
    password TEXT,
    name TEXT,
    age INTEGER,
    role TEXT, -- 'finder' or 'seller'
    status TEXT DEFAULT 'pending_onboarding', -- 'pending_onboarding', 'pending_verification', 'active'
    hourly_rate REAL DEFAULT 0,
    bio TEXT,
    location TEXT, -- Full address or city
    city TEXT,
    state TEXT,
    country TEXT,
    social_links TEXT, -- JSON
    video_url TEXT,
    avatar_url TEXT,
    stripe_account_id TEXT,
    stripe_onboarding_complete BOOLEAN DEFAULT 0,
    verification_tier TEXT DEFAULT 'standard', -- 'standard', 'pro', 'celebrity'
    verification_level TEXT DEFAULT 'unverified', -- 'unverified', 'basic', 'silver', 'gold', 'black'
    subscription_tier TEXT DEFAULT 'standard', -- 'standard', 'black_card'
    withdrawal_methods TEXT, -- JSON: { paypal: string, payoneer: string }
    payment_verified BOOLEAN DEFAULT 0,
    kyc_status TEXT DEFAULT 'unverified', -- 'unverified', 'pending', 'verified'
    identity_verified BOOLEAN DEFAULT 0,
    proof_of_funds_verified BOOLEAN DEFAULT 0,
    trust_score INTEGER DEFAULT 500,
    rank_level TEXT DEFAULT 'New User',
    current_vibe TEXT DEFAULT 'Chill', -- 'Romantic', 'Professional', 'Adventurous', 'Chill', 'Excited', 'Mysterious'
    availability TEXT DEFAULT 'Available', -- 'Available', 'Busy', 'Away'
    can_travel BOOLEAN DEFAULT 0,
    flag_count INTEGER DEFAULT 0,
    last_flag_date DATETIME,
    public_key TEXT, -- Base64 encoded public key
    last_active DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS verification_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL, -- 'identity', 'funds', 'social'
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    document_url TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS trust_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    change_amount INTEGER NOT NULL,
    reason TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS system_notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT,
    message TEXT,
    type TEXT, -- 'warning', 'restriction', 'info'
    read BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    tier TEXT,
    stripe_subscription_id TEXT,
    status TEXT, -- 'active', 'canceled', 'past_due'
    current_period_end DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS user_media (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    url TEXT,
    type TEXT, -- 'photo', 'video'
    is_blurred BOOLEAN DEFAULT 0,
    category TEXT, -- 'Relationship', 'FWB', 'Linkup', etc.
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    finder_id INTEGER,
    title TEXT,
    description TEXT,
    budget REAL,
    budget_type TEXT, -- 'hourly' or 'fixed'
    category TEXT,
    status TEXT DEFAULT 'open',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(finder_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS gigs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER,
    title TEXT,
    description TEXT,
    price REAL,
    category TEXT,
    image_url TEXT,
    status TEXT DEFAULT 'published', -- 'published', 'draft'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(seller_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS proposals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER,
    seller_id INTEGER,
    cover_letter TEXT,
    bid_amount REAL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(request_id) REFERENCES requests(id),
    FOREIGN KEY(seller_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    finder_id INTEGER,
    seller_id INTEGER,
    gig_id INTEGER,
    offer_id TEXT,
    request_id INTEGER,
    proposal_id INTEGER,
    amount REAL, -- Base price
    finder_fee REAL, -- 10%
    platform_fee REAL, -- 20% from seller
    total_paid REAL, -- amount + finder_fee
    requirements TEXT, -- JSON
    stripe_payment_intent_id TEXT,
    status TEXT DEFAULT 'pending', -- 'pending', 'escrowed', 'completed', 'cancelled', 'disputed'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(finder_id) REFERENCES users(id),
    FOREIGN KEY(seller_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS safety_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    user_id INTEGER,
    type TEXT, -- 'check_in', 'check_out', 'panic'
    lat REAL,
    lng REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    reviewer_id INTEGER,
    reviewee_id INTEGER,
    rating INTEGER,
    comment TEXT,
    video_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id)
  );

  CREATE TABLE IF NOT EXISTS profile_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER,
    viewer_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(seller_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER,
    receiver_id INTEGER,
    content TEXT,
    is_encrypted BOOLEAN DEFAULT 0,
    content_type TEXT DEFAULT 'text', -- 'text', 'image', 'video', 'offer'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(sender_id) REFERENCES users(id),
    FOREIGN KEY(receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    title TEXT,
    description TEXT,
    amount REAL,
    status TEXT DEFAULT 'pending', -- 'pending', 'escrowed', 'submitted', 'approved', 'disputed'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id)
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    content TEXT,
    media_url TEXT,
    media_type TEXT, -- 'image', 'video'
    mood TEXT, -- e.g., 'Adventurous', 'Romantic'
    location TEXT,
    likes_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS post_likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER,
    user_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(post_id, user_id),
    FOREIGN KEY(post_id) REFERENCES posts(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS post_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER,
    user_id INTEGER,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(post_id) REFERENCES posts(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS disputes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER,
    milestone_id INTEGER,
    initiator_id INTEGER,
    reason TEXT,
    status TEXT DEFAULT 'open', -- 'open', 'resolved', 'cancelled'
    resolution TEXT, -- JSON
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(milestone_id) REFERENCES milestones(id),
    FOREIGN KEY(initiator_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    method TEXT NOT NULL, -- 'paypal', 'payoneer', 'stripe'
    details TEXT NOT NULL, -- JSON string of the method details
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'completed'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    processed_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    subject TEXT,
    message TEXT,
    status TEXT DEFAULT 'open', -- 'open', 'in_progress', 'resolved', 'closed'
    priority TEXT DEFAULT 'medium', -- 'low', 'medium', 'high'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS ticket_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id INTEGER,
    sender_id INTEGER,
    message TEXT,
    is_admin BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(ticket_id) REFERENCES support_tickets(id)
  );

  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    target_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (target_id) REFERENCES users (id),
    UNIQUE(user_id, target_id)
  );

  CREATE TABLE IF NOT EXISTS availability (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    is_recurring BOOLEAN DEFAULT 0,
    day_of_week INTEGER, -- 0-6 for recurring
    status TEXT DEFAULT 'available', -- 'available', 'blocked'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (seller_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER, -- Optional, if linked to a paid order
    finder_id INTEGER NOT NULL,
    seller_id INTEGER NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    status TEXT DEFAULT 'pending', -- 'pending', 'confirmed', 'cancelled', 'completed'
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders (id),
    FOREIGN KEY (finder_id) REFERENCES users (id),
    FOREIGN KEY (seller_id) REFERENCES users (id)
  );

  CREATE TABLE IF NOT EXISTS tips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    message TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users (id),
    FOREIGN KEY (receiver_id) REFERENCES users (id)
  );
`);

// Migration: Add new columns if they don't exist
try { db.exec("ALTER TABLE users ADD COLUMN username TEXT UNIQUE"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN city TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN offer_id TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN requirements TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN safe_word TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN safe_word TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN stripe_account_id TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN withdrawal_methods TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN payment_verified BOOLEAN DEFAULT 0"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN kyc_status TEXT DEFAULT 'unverified'"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN rank_level TEXT DEFAULT 'New User'"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN flag_count INTEGER DEFAULT 0"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN last_flag_date DATETIME"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN category TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN stripe_payment_intent_id TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN trust_score INTEGER DEFAULT 500"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN verification_level TEXT DEFAULT 'unverified'"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN identity_verified BOOLEAN DEFAULT 0"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN proof_of_funds_verified BOOLEAN DEFAULT 0"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN last_active DATETIME DEFAULT CURRENT_TIMESTAMP"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN can_travel BOOLEAN DEFAULT 0"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN availability TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN alias_name TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN search_tags TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE users ADD COLUMN earnings REAL DEFAULT 0"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN delivery_content TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN delivery_media TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN delivered_at DATETIME"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN auto_complete_at DATETIME"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN dispute_reason TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE orders ADD COLUMN dispute_status TEXT"); } catch (e) {}
try { db.exec("ALTER TABLE gigs ADD COLUMN status TEXT DEFAULT 'published'"); } catch (e) {}
try { db.exec("ALTER TABLE gigs ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP"); } catch (e) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS gig_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    gig_id INTEGER,
    viewer_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(gig_id) REFERENCES gigs(id)
  );
`);

// Dummy Data Initialization
const userCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
if (userCount.count === 0) {
  db.prepare("INSERT INTO users (name, email, age, role, status, hourly_rate, bio, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("Admin User", "admin@amore.com", 30, "admin", "active", 0, "Platform Administrator", "Global");
  
  db.prepare("INSERT INTO users (name, email, age, role, status, hourly_rate, bio, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("Sarah Finder", "sarah@example.com", 24, "finder", "active", 0, "Looking for a meaningful connection.", "New York");
  
  db.prepare("INSERT INTO users (name, email, age, role, status, hourly_rate, bio, location) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run("Mike Seller", "mike@example.com", 28, "seller", "active", 45, "Professional companion for events and dates.", "London");

  db.prepare("INSERT INTO requests (finder_id, title, description, budget, budget_type, category) VALUES (?, ?, ?, ?, ?, ?)")
    .run(2, "Wedding Date Needed", "I need a plus one for my sister's wedding next month. Must be polite and well-dressed.", 150, "fixed", "Events");

  db.prepare("INSERT INTO gigs (seller_id, title, description, price, category) VALUES (?, ?, ?, ?, ?)")
    .run(3, "Dinner Companion", "I will accompany you to a dinner of your choice and provide great conversation.", 50, "Companionship");
}

async function startServer() {
const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Serve uploads statically
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
  }
  app.use("/uploads", express.static(uploadsDir));

  // File Upload API
  app.post("/api/upload", (req, res) => {
    try {
      const { filename, fileData } = req.body;
      if (!filename || !fileData) {
        return res.status(400).json({ error: "Missing filename or fileData" });
      }
      const matches = fileData.match(/^data:(.+);base64,(.+)$/);
      let base64Content = fileData;
      if (matches && matches.length === 3) {
        base64Content = matches[2];
      }
      const buffer = Buffer.from(base64Content, "base64");
      const uniqueFilename = `${Date.now()}_${filename.replace(/\s+/g, "_")}`;
      const filePath = path.join(uploadsDir, uniqueFilename);
      fs.writeFileSync(filePath, buffer);
      res.json({ url: `/uploads/${uniqueFilename}` });
    } catch (err: any) {
      console.error("Upload error:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // AI Proxy Endpoints
  app.post("/api/ai/recommendations", async (req, res) => {
    try {
      const { request, availableGigs } = req.body;
      const result = await aiService.getRecommendations(request, availableGigs);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/draft-proposal", async (req, res) => {
    try {
      const { request, seller } = req.body;
      const draftText = await aiService.draftProposal(request, seller);
      res.json({ draftText });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/moderate-content", async (req, res) => {
    try {
      const { text } = req.body;
      const result = await aiService.moderateContent(text);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/personalized-feed", async (req, res) => {
    try {
      const { user, availableGigs } = req.body;
      const result = await aiService.getPersonalizedFeed(user, availableGigs);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/optimize-profile", async (req, res) => {
    try {
      const { user, gigs } = req.body;
      const result = await aiService.optimizeProfile(user, gigs);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/find-matches", async (req, res) => {
    try {
      const { query, availableGigs, userTier } = req.body;
      const result = await aiService.findMatches(query, availableGigs, userTier);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/check-disloyalty", async (req, res) => {
    try {
      const { text } = req.body;
      const result = await aiService.checkDisloyalty(text);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/moderate-media", async (req, res) => {
    try {
      const { base64Data, mimeType } = req.body;
      const result = await aiService.moderateMedia(base64Data, mimeType);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/support-query", async (req, res) => {
    try {
      const { query, userContext } = req.body;
      const responseText = await aiService.handleSupportQuery(query, userContext);
      res.json({ responseText });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/ai/scan-message-for-safety", async (req, res) => {
    try {
      const { text, senderRole } = req.body;
      const result = await aiService.scanMessageForSafety(text, senderRole);
      res.json(result);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: e.message });
    }
  });

  // Test / Partner MVP Helper Endpoints
  app.get("/api/test/quick-stats", (req, res) => {
    try {
      const usersCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
      const gigsCount = db.prepare("SELECT COUNT(*) as count FROM gigs").get() as any;
      const ordersCount = db.prepare("SELECT COUNT(*) as count FROM orders").get() as any;
      const messagesCount = db.prepare("SELECT COUNT(*) as count FROM messages").get() as any;
      res.json({
        users: usersCount?.count || 0,
        gigs: gigsCount?.count || 0,
        orders: ordersCount?.count || 0,
        messages: messagesCount?.count || 0
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/test/setup-accounts", (req, res) => {
    try {
      // 1. Setup Test Finder/Buyer
      let finder = db.prepare("SELECT * FROM users WHERE email = ?").get("client@amore.com") as any;
      if (!finder) {
        const info = db.prepare(`
          INSERT INTO users (email, password, name, age, role, subscription_tier, location, bio, avatar_url)
          VALUES ('client@amore.com', 'password', 'Elena (Finder/Client)', 27, 'finder', 'diamond', 'New York, USA', 'Seeking high-class event companions & models for upcoming private socials.', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop')
        `).run();
        finder = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
      }

      // 2. Setup Test Seller/Service Provider
      let seller = db.prepare("SELECT * FROM users WHERE email = ?").get("provider@amore.com") as any;
      if (!seller) {
        const info = db.prepare(`
          INSERT INTO users (email, password, name, age, role, hourly_rate, location, bio, category, alias_name, search_tags, avatar_url, kyc_status, verification_tier, earnings)
          VALUES ('provider@amore.com', 'password', 'Xavier (Service Provider)', 29, 'seller', 250, 'Miami, USA', 'Professional high-fashion model and luxury companion. Elegant, discrete, and worldly.', 'Model', 'Xavier Grey', 'Model, Companion, Luxury', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop', 'verified', 'pro', 12500)
        `).run();
        seller = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);

        // Add a sample gig for him
        db.prepare(`
          INSERT INTO gigs (seller_id, title, description, category, rate, image_url, status)
          VALUES (?, 'Premium Professional Model & Companion Gigs', 'Invaluable high-fashion presence, elite dinner events companion services, and luxury travel representation.', 'Model', 250, 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?q=80&w=600&auto=format&fit=crop', 'published')
        `).run(seller.id);
      }

      res.json({ success: true, finder, seller });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Auth: Signup
  app.post("/api/auth/signup", (req, res) => {
    const { email, password, name, age, role, username } = req.body;
    try {
      const info = db.prepare("INSERT INTO users (email, password, name, age, role, username) VALUES (?, ?, ?, ?, ?, ?)")
        .run(email, password || 'password', name, age || null, role, username || null);
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
      res.json(user);
    } catch (e: any) {
      res.status(400).json({ error: "Email or Username already exists" });
    }
  });

  // Auth: Login
  app.post("/api/auth/login", (req, res) => {
    const { email, password, username } = req.body;
    const identifier = email || username || "";
    try {
      const user = db.prepare("SELECT * FROM users WHERE (email = ? OR username = ?) AND password = ?")
        .get(identifier, identifier, password);
      if (user) {
        res.json(user);
      } else {
        res.status(401).json({ error: "Invalid credentials" });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Auth: Google Sign-In (Simulated proxy)
  app.post("/api/auth/google", (req, res) => {
    const { email, name, avatarUrl, username, role } = req.body;
    try {
      let user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;
      if (user) {
        return res.json(user);
      }
      
      const generatedUsername = username || email.split("@")[0] + Math.floor(Math.random() * 1000);
      const info = db.prepare(`
        INSERT INTO users (email, password, name, avatar_url, username, role, status)
        VALUES (?, 'google_oauth_bypass_secure_token', ?, ?, ?, ?, 'pending_onboarding')
      `).run(email, name, avatarUrl, generatedUsername, role || 'finder');
      
      user = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
      res.json(user);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to authenticate with Google" });
    }
  });

  // Helper to calculate seller rank
  const getSellerRank = (userId: number) => {
    const user = db.prepare("SELECT created_at, kyc_status, role FROM users WHERE id = ?").get(userId) as any;
    if (!user) return null;

    const daysOnPlatform = (Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24);
    
    // New Ranking System
    let rankTitle = 'New User';
    let rankLevel = 0;
    let rankColor = 'zinc';

    if (daysOnPlatform >= 30 && user.kyc_status === 'verified') {
      rankTitle = 'Advanced User';
      rankLevel = 1;
      rankColor = 'emerald';
    }

    // Legacy/Performance Ranks for Sellers
    if (user.role === 'seller') {
      const stats = db.prepare(`
        SELECT 
          COUNT(*) as total_orders,
          SUM(amount) as total_earnings,
          (SELECT AVG(rating) FROM reviews WHERE reviewee_id = ?) as avg_rating,
          (SELECT COUNT(DISTINCT finder_id) FROM orders WHERE seller_id = ?) as unique_clients
        FROM orders 
        WHERE seller_id = ? AND status = 'completed'
      `).get(userId, userId, userId) as any;

      if (stats && stats.total_orders > 0) {
        const uniqueClients = stats.unique_clients || 0;
        const totalOrders = stats.total_orders || 0;
        const returningClients = totalOrders - uniqueClients;
        const returningRate = totalOrders > 0 ? (returningClients / totalOrders) * 100 : 0;

        // Elite (Rank 3)
        if (totalOrders >= 50 && stats.total_earnings >= 15000 && daysOnPlatform >= 90 && returningRate >= 60) {
          return { level: 3, title: 'Elite Seller', color: 'indigo' };
        }
        // Pro (Rank 2)
        if (totalOrders >= 20 && stats.total_earnings >= 5000 && daysOnPlatform >= 90 && stats.avg_rating >= 5 && returningClients >= 10) {
          return { level: 2, title: 'Pro Seller', color: 'rose' };
        }
      }
    }

    return { level: rankLevel, title: rankTitle, color: rankColor };
  };

  app.get("/api/users/:id", (req, res) => {
    try {
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id) as any;
      if (user) {
        user.rank = getSellerRank(user.id);
        try {
          user.withdrawal_methods = user.withdrawal_methods ? JSON.parse(user.withdrawal_methods) : {};
        } catch (e) {
          user.withdrawal_methods = {};
        }
        res.json(user);
      } else {
        res.status(404).json({ error: "User not found" });
      }
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // User: Update Profile (Onboarding)
  app.put("/api/users/:id", (req, res) => {
    const { 
      name, age, bio, location, city, state, country, 
      hourly_rate, video_url, social_links, status, 
      profile_photo, avatar_url, category, can_travel, availability,
      alias_name, search_tags
    } = req.body;
    
    try {
      const currentUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as any;
      if (!currentUser) return res.status(404).json({ error: 'User not found' });

      const finalAvatar = avatar_url || profile_photo || currentUser.avatar_url;
      const finalSocialLinks = social_links ? JSON.stringify(social_links) : currentUser.social_links;

      db.prepare(`
        UPDATE users 
        SET name = ?, 
            age = ?, 
            bio = ?, 
            location = ?, 
            city = ?, 
            state = ?, 
            country = ?, 
            hourly_rate = ?, 
            video_url = ?, 
            social_links = ?, 
            status = ?, 
            avatar_url = ?,
            category = ?,
            can_travel = ?,
            availability = ?,
            alias_name = ?,
            search_tags = ?
        WHERE id = ?
      `).run(
        name !== undefined ? name : currentUser.name,
        age !== undefined ? age : currentUser.age,
        bio !== undefined ? bio : currentUser.bio,
        location !== undefined ? location : currentUser.location,
        city !== undefined ? city : (location !== undefined ? location : currentUser.city),
        state !== undefined ? state : currentUser.state,
        country !== undefined ? country : currentUser.country,
        hourly_rate !== undefined ? hourly_rate : currentUser.hourly_rate,
        video_url !== undefined ? video_url : currentUser.video_url,
        finalSocialLinks,
        status !== undefined ? status : currentUser.status,
        finalAvatar,
        category !== undefined ? category : currentUser.category,
        can_travel !== undefined ? (can_travel ? 1 : 0) : currentUser.can_travel,
        availability !== undefined ? availability : currentUser.availability,
        alias_name !== undefined ? alias_name : currentUser.alias_name,
        search_tags !== undefined ? search_tags : currentUser.search_tags,
        req.params.id
      );
      res.json({ success: true });
    } catch (e: any) {
      console.error(e);
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/users/:id/public-key", (req, res) => {
    const { publicKey } = req.body;
    try {
      db.prepare("UPDATE users SET public_key = ? WHERE id = ?").run(publicKey, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Order Delivery
  app.post("/api/orders/:id/deliver", (req, res) => {
    const { content, media } = req.body;
    if (!content || content.length < 500) {
      return res.status(400).json({ error: "Delivery summary must be at least 500 characters." });
    }
    try {
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id) as any;
      if (!order) return res.status(404).json({ error: "Order not found" });

      const autoReleaseDate = new Date();
      autoReleaseDate.setDate(autoReleaseDate.getDate() + 14);

      db.prepare(`
        UPDATE orders 
        SET status = 'delivered', 
            delivery_content = ?, 
            delivery_media = ?, 
            delivered_at = CURRENT_TIMESTAMP,
            auto_complete_at = ?
        WHERE id = ?
      `).run(content, media ? JSON.stringify(media) : null, autoReleaseDate.toISOString(), req.params.id);

      // Notify Buyer
      db.prepare("INSERT INTO system_notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)").run(
        order.finder_id,
        "Order Delivered",
        "The seller has submitted the delivery for your order. Please review it within 14 days.",
        "info"
      );

      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Order Acceptance & Dispute
  app.post("/api/orders/:id/accept", (req, res) => {
    try {
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id) as any;
      if (!order || order.status !== 'delivered') return res.status(400).json({ error: "Order cannot be accepted" });

      db.transaction(() => {
        db.prepare("UPDATE orders SET status = 'completed' WHERE id = ?").run(req.params.id);
        db.prepare("UPDATE users SET earnings = earnings + ? WHERE id = ?").run(order.amount, order.seller_id);
      })();

      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/orders/:id/dispute", (req, res) => {
    const { reason } = req.body;
    try {
      db.prepare("UPDATE orders SET status = 'disputed', dispute_reason = ?, dispute_status = 'open' WHERE id = ?")
        .run(reason, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/orders/:id/cancel", (req, res) => {
    try {
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id) as any;
      if (!order || order.status !== 'disputed') return res.status(400).json({ error: "Only disputed orders can be cancelled by the platform/client if applicable" });

      db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // User: Update Withdrawal Methods
  app.put("/api/users/:id/withdrawal-methods", (req, res) => {
    const { methods } = req.body;
    try {
      db.prepare("UPDATE users SET withdrawal_methods = ? WHERE id = ?").run(JSON.stringify(methods), req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // User: Verify Payment (Finder)
  app.put("/api/users/:id/verify-payment", (req, res) => {
    try {
      db.prepare("UPDATE users SET payment_verified = 1 WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // User: Verify Identity (KYC)
  app.post("/api/users/:id/verify-identity", (req, res) => {
    try {
      // Simulate 3rd party verification
      db.prepare("UPDATE users SET kyc_status = 'verified' WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // User Media: Save media
  app.post("/api/user-media", (req, res) => {
    const { userId, media, category } = req.body;
    try {
      const stmt = db.prepare("INSERT INTO user_media (user_id, url, type, is_blurred, category) VALUES (?, ?, ?, ?, ?)");
      for (const item of media) {
        if (item && item.url) {
          stmt.run(userId, item.url, item.type, item.is_blurred ? 1 : 0, category);
        }
      }
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // User Media: Get media
  app.get("/api/user-media/:userId", (req, res) => {
    const media = db.prepare("SELECT * FROM user_media WHERE user_id = ?").all(req.params.userId);
    res.json(media);
  });

  // User Media: Delete media
  app.delete("/api/user-media/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM user_media WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Marketplace: Get Requests (with age-gating and filters)
  app.get("/api/requests", (req, res) => {
    const { viewerAge, category, finderId, state, country, paymentVerified, minPrice, maxPrice, sortBy, availability, canTravel } = req.query;
    let query = "SELECT r.*, u.name as finder_name, u.avatar_url as finder_avatar, u.state, u.country, u.payment_verified, u.availability, u.can_travel FROM requests r JOIN users u ON r.finder_id = u.id WHERE 1=1";
    const params: any[] = [];

    if (paymentVerified === 'true') {
      query += " AND u.payment_verified = 1";
    }

    if (availability) {
      query += " AND u.availability = ?";
      params.push(availability);
    }

    if (canTravel === 'true') {
      query += " AND u.can_travel = 1";
    }

    if (finderId) {
      query += " AND r.finder_id = ?";
      params.push(finderId);
    } else if (viewerAge) {
      const age = parseInt(viewerAge as string);
      if (age < 18) query += " AND u.age < 18";
      else query += " AND u.age >= 18";
    }

    if (category) {
      query += " AND r.category = ?";
      params.push(category);
    }

    if (state) {
      query += " AND u.state = ?";
      params.push(state);
    }

    if (country) {
      query += " AND u.country = ?";
      params.push(country);
    }

    if (minPrice) {
      query += " AND r.budget >= ?";
      params.push(parseInt(minPrice as string));
    }

    if (maxPrice) {
      query += " AND r.budget <= ?";
      params.push(parseInt(maxPrice as string));
    }

    if (sortBy === 'price_asc') {
      query += " ORDER BY r.budget ASC";
    } else if (sortBy === 'price_desc') {
      query += " ORDER BY r.budget DESC";
    } else {
      query += " ORDER BY r.created_at DESC";
    }
    
    const requests = db.prepare(query).all(params);
    res.json(requests);
  });

  // Marketplace: Get Gigs (Project Catalog)
  // Profile Views
  app.post("/api/profile-views", (req, res) => {
    const { sellerId, viewerId } = req.body;
    try {
      db.prepare("INSERT INTO profile_views (seller_id, viewer_id) VALUES (?, ?)").run(sellerId, viewerId);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.get("/api/gigs", (req, res) => {
    const { viewerAge, category, sellerId, state, country, subscriptionTier, minPrice, maxPrice, sortBy, status, availability, canTravel } = req.query;
    let query = "SELECT g.*, u.name as seller_name, u.avatar_url as seller_avatar, u.state, u.country, u.verification_tier, u.availability, u.can_travel FROM gigs g JOIN users u ON g.seller_id = u.id WHERE 1=1";
    const params: any[] = [];

    if (status) {
      query += " AND g.status = ?";
      params.push(status);
    } else {
      query += " AND g.status = 'published'";
    }

    if (subscriptionTier !== 'black_card') {
      query += " AND u.verification_tier != 'celebrity'";
    }

    if (availability) {
      query += " AND u.availability = ?";
      params.push(availability);
    }

    if (canTravel === 'true') {
      query += " AND u.can_travel = 1";
    }

    if (sellerId) {
      query += " AND g.seller_id = ?";
      params.push(sellerId);
    } else if (viewerAge) {
      const age = parseInt(viewerAge as string);
      if (age < 18) query += " AND u.age < 18";
      else query += " AND u.age >= 18";
    }

    if (category) {
      query += " AND g.category = ?";
      params.push(category);
    }

    if (state) {
      query += " AND u.state = ?";
      params.push(state);
    }

    if (country) {
      query += " AND u.country = ?";
      params.push(country);
    }

    if (minPrice) {
      query += " AND g.price >= ?";
      params.push(parseInt(minPrice as string));
    }

    if (maxPrice) {
      query += " AND g.price <= ?";
      params.push(parseInt(maxPrice as string));
    }

    if (sortBy === 'price_asc') {
      query += " ORDER BY g.price ASC";
    } else if (sortBy === 'price_desc') {
      query += " ORDER BY g.price DESC";
    } else {
      query += " ORDER BY g.created_at DESC";
    }

    const gigs = db.prepare(query).all(params) as any[];
    const gigsWithRank = gigs.map(gig => ({
      ...gig,
      rank: getSellerRank(gig.seller_id)
    }));
    res.json(gigsWithRank);
  });

  // Lounge: Get all posts
  app.get("/api/posts", (req, res) => {
    const { userId } = req.query;
    try {
      const query = `
        SELECT p.*, u.name as user_name, u.avatar_url as user_avatar, u.role as user_role,
        (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id) as likes_count,
        (SELECT COUNT(*) FROM post_likes WHERE post_id = p.id AND user_id = ?) as is_liked,
        (SELECT COUNT(*) FROM post_replies WHERE post_id = p.id) as replies_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        ORDER BY p.created_at DESC
      `;
      const posts = db.prepare(query).all(userId || 0);
      res.json(posts);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Lounge: Create a post
  app.post("/api/posts", (req, res) => {
    const { userId, content, mediaUrl, mediaType, mood, location } = req.body;
    try {
      const result = db.prepare(`
        INSERT INTO posts (user_id, content, media_url, media_type, mood, location)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(userId, content, mediaUrl, mediaType, mood, location);
      
      const newPost = db.prepare(`
        SELECT p.*, u.name as user_name, u.avatar_url as user_avatar, u.role as user_role,
        0 as likes_count, 0 as is_liked, 0 as replies_count
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
      `).get(result.lastInsertRowid);

      broadcastToAll({ type: "lounge_update", action: "new_post", post: newPost });
      res.json({ success: true, id: result.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Lounge: Like/Unlike a post
  app.post("/api/posts/:id/like", (req, res) => {
    const { userId } = req.body;
    const postId = req.params.id;
    try {
      const existing = db.prepare("SELECT id FROM post_likes WHERE post_id = ? AND user_id = ?").get(postId, userId);
      let liked = false;
      if (existing) {
        db.prepare("DELETE FROM post_likes WHERE post_id = ? AND user_id = ?").run(postId, userId);
        liked = false;
      } else {
        db.prepare("INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)").run(postId, userId);
        liked = true;
      }
      
      const likesCount = db.prepare("SELECT COUNT(*) as count FROM post_likes WHERE post_id = ?").get(postId).count;
      broadcastToAll({ type: "lounge_update", action: "like", postId, likesCount });
      
      res.json({ success: true, liked });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Lounge: Get replies for a post
  app.get("/api/posts/:id/replies", (req, res) => {
    try {
      const replies = db.prepare(`
        SELECT r.*, u.name as user_name, u.avatar_url as user_avatar, u.role as user_role
        FROM post_replies r
        JOIN users u ON r.user_id = u.id
        WHERE r.post_id = ?
        ORDER BY r.created_at ASC
      `).all(req.params.id);
      res.json(replies);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Lounge: Create a reply
  app.post("/api/posts/:id/replies", (req, res) => {
    const { userId, content } = req.body;
    const postId = req.params.id;
    try {
      const result = db.prepare(`
        INSERT INTO post_replies (post_id, user_id, content)
        VALUES (?, ?, ?)
      `).run(postId, userId, content);

      const repliesCount = db.prepare("SELECT COUNT(*) as count FROM post_replies WHERE post_id = ?").get(postId).count;
      broadcastToAll({ type: "lounge_update", action: "reply", postId, repliesCount });

      res.json({ success: true, id: result.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Lounge: Delete a post
  app.delete("/api/posts/:id", (req, res) => {
    const { userId } = req.body;
    const postId = req.params.id;
    try {
      const post = db.prepare("SELECT user_id FROM posts WHERE id = ?").get(postId);
      if (!post) return res.status(404).json({ error: "Post not found" });
      if (post.user_id !== userId) return res.status(403).json({ error: "Unauthorized" });

      db.prepare("DELETE FROM post_likes WHERE post_id = ?").run(postId);
      db.prepare("DELETE FROM post_replies WHERE post_id = ?").run(postId);
      db.prepare("DELETE FROM posts WHERE id = ?").run(postId);

      broadcastToAll({ type: "lounge_update", action: "delete_post", postId: parseInt(postId) });
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Lounge: Delete a reply
  app.delete("/api/replies/:id", (req, res) => {
    const { userId } = req.body;
    const replyId = req.params.id;
    try {
      const reply = db.prepare("SELECT user_id, post_id FROM post_replies WHERE id = ?").get(replyId);
      if (!reply) return res.status(404).json({ error: "Reply not found" });
      if (reply.user_id !== userId) return res.status(403).json({ error: "Unauthorized" });

      db.prepare("DELETE FROM post_replies WHERE id = ?").run(replyId);

      const repliesCount = db.prepare("SELECT COUNT(*) as count FROM post_replies WHERE post_id = ?").get(reply.post_id).count;
      broadcastToAll({ type: "lounge_update", action: "reply", postId: reply.post_id, repliesCount });

      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Lounge: Get Stats
  app.get("/api/lounge/stats", (req, res) => {
    try {
      const activeMembers = db.prepare("SELECT COUNT(*) as count FROM users WHERE status = 'active'").get().count;
      const trendingMood = db.prepare(`
        SELECT mood, COUNT(*) as count 
        FROM posts 
        WHERE created_at > datetime('now', '-7 days')
        GROUP BY mood 
        ORDER BY count DESC 
        LIMIT 1
      `).get();
      
      res.json({
        activeMembers: activeMembers + 1200, // Add base for "premium" feel
        trendingMood: trendingMood?.mood || 'Romantic'
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Dashboard: Update Current Vibe
  app.put("/api/users/:id/vibe", (req, res) => {
    const { vibe } = req.body;
    try {
      db.prepare("UPDATE users SET current_vibe = ? WHERE id = ?").run(vibe, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Dashboard: Update Safe-word
  app.put("/api/users/:id/safeword", (req, res) => {
    const { safeWord } = req.body;
    try {
      db.prepare("UPDATE users SET safe_word = ? WHERE id = ?").run(safeWord, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Dashboard: Get Daily Matches (Simulated AI)
  app.get("/api/users/:id/daily-matches", (req, res) => {
    try {
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id) as any;
      if (!user) return res.status(404).json({ error: "User not found" });

      const targetRole = user.role === 'finder' ? 'seller' : 'finder';
      
      // Get 3 random users of the target role
      const matches = db.prepare(`
        SELECT id, name, avatar_url, role, current_vibe, location, verification_tier 
        FROM users 
        WHERE role = ? AND id != ? 
        ORDER BY RANDOM() 
        LIMIT 3
      `).all(targetRole, user.id);

      res.json(matches);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Create Request
  app.post("/api/requests", (req, res) => {
    const { finderId, title, description, budget, budgetType, category } = req.body;
    const info = db.prepare("INSERT INTO requests (finder_id, title, description, budget, budget_type, category) VALUES (?, ?, ?, ?, ?, ?)")
      .run(finderId, title, description, budget, budgetType, category);
    res.json({ id: info.lastInsertRowid });
  });

  // Gigs: Create
  app.post("/api/gigs", (req, res) => {
    const { sellerId, title, description, price, category, image_url, status } = req.body;
    try {
      const info = db.prepare("INSERT INTO gigs (seller_id, title, description, price, category, image_url, status) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .run(sellerId, title, description, price, category, image_url, status || 'published');
      res.json({ id: info.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Gigs: Update
  app.put("/api/gigs/:id", (req, res) => {
    const { title, description, price, category, image_url, status } = req.body;
    try {
      db.prepare(`
        UPDATE gigs 
        SET title = ?, description = ?, price = ?, category = ?, image_url = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(title, description, price, category, image_url, status, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Gigs: Delete
  app.delete("/api/gigs/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM gigs WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Favorites
  app.get("/api/favorites/:userId", (req, res) => {
    try {
      const favorites = db.prepare(`
        SELECT f.*, u.name, u.avatar_url, u.category, u.hourly_rate, u.location, u.verification_level 
        FROM favorites f 
        JOIN users u ON f.target_id = u.id 
        WHERE f.user_id = ?
      `).all(req.params.userId);
      res.json(favorites);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/favorites", (req, res) => {
    const { userId, targetId } = req.body;
    try {
      db.prepare("INSERT INTO favorites (user_id, target_id) VALUES (?, ?)").run(userId, targetId);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.delete("/api/favorites", (req, res) => {
    const { userId, targetId } = req.body;
    try {
      db.prepare("DELETE FROM favorites WHERE user_id = ? AND target_id = ?").run(userId, targetId);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // --- Availability & Bookings ---
  app.get("/api/availability/:sellerId", (req, res) => {
    try {
      const availability = db.prepare("SELECT * FROM availability WHERE seller_id = ? ORDER BY start_time ASC").all(req.params.sellerId);
      res.json(availability);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/availability", (req, res) => {
    const { seller_id, start_time, end_time, is_recurring, day_of_week } = req.body;
    try {
      const result = db.prepare(
        "INSERT INTO availability (seller_id, start_time, end_time, is_recurring, day_of_week) VALUES (?, ?, ?, ?, ?)"
      ).run(seller_id, start_time, end_time, is_recurring || 0, day_of_week || null);
      res.json({ id: result.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.delete("/api/availability/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM availability WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.get("/api/bookings/:userId", (req, res) => {
    try {
      const bookings = db.prepare(`
        SELECT b.*, f.name as finder_name, s.name as seller_name 
        FROM bookings b 
        JOIN users f ON b.finder_id = f.id 
        JOIN users s ON b.seller_id = s.id 
        WHERE b.finder_id = ? OR b.seller_id = ? 
        ORDER BY b.start_time DESC
      `).all(req.params.userId, req.params.userId);
      res.json(bookings);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/bookings", (req, res) => {
    const { finder_id, seller_id, start_time, end_time, order_id, notes } = req.body;
    try {
      const result = db.prepare(
        "INSERT INTO bookings (finder_id, seller_id, start_time, end_time, order_id, notes) VALUES (?, ?, ?, ?, ?, ?)"
      ).run(finder_id, seller_id, start_time, end_time, order_id || null, notes || "");
      res.json({ id: result.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.patch("/api/bookings/:id", (req, res) => {
    const { status } = req.body;
    try {
      db.prepare("UPDATE bookings SET status = ? WHERE id = ?").run(status, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Wallet & Transactions
  app.get("/api/wallet/balance/:userId", (req, res) => {
    try {
      const userId = req.params.userId;
      
      // Available Balance (from users table)
      const user = db.prepare("SELECT earnings FROM users WHERE id = ?").get(userId) as any;
      
      // Pending Balance (escrowed orders)
      const pending = db.prepare("SELECT SUM(amount) as total FROM orders WHERE seller_id = ? AND status = 'escrowed'").get(userId) as any;
      
      res.json({
        available: user?.earnings || 0,
        pending: pending?.total || 0
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.get("/api/wallet/transactions/:userId", (req, res) => {
    try {
      const userId = req.params.userId;
      
      // Orders (as seller)
      const orders = db.prepare(`
        SELECT 'order' as type, id, amount, status, created_at, finder_id as counterparty_id, 
        (SELECT name FROM users WHERE id = finder_id) as counterparty_name
        FROM orders WHERE seller_id = ?
      `).all(userId) as any[];

      // Tips (as receiver)
      const tips = db.prepare(`
        SELECT 'tip' as type, id, amount, status, created_at, sender_id as counterparty_id,
        (SELECT name FROM users WHERE id = sender_id) as counterparty_name
        FROM tips WHERE receiver_id = ?
      `).all(userId) as any[];

      // Withdrawals
      const withdrawals = db.prepare(`
        SELECT 'withdrawal' as type, id, amount, status, created_at, NULL as counterparty_id,
        method as counterparty_name
        FROM withdrawals WHERE user_id = ?
      `).all(userId) as any[];

      const allTransactions = [...orders, ...tips, ...withdrawals].sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      res.json(allTransactions);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/wallet/withdraw", (req, res) => {
    const { userId, amount, method, details } = req.body;
    try {
      const user = db.prepare("SELECT earnings FROM users WHERE id = ?").get(userId) as any;
      if (!user || user.earnings < amount) {
        return res.status(400).json({ error: "Insufficient balance" });
      }

      db.transaction(() => {
        // Create withdrawal record
        db.prepare("INSERT INTO withdrawals (user_id, amount, method, details, status) VALUES (?, ?, ?, ?, 'pending')")
          .run(userId, amount, method, JSON.stringify(details));
        
        // Deduct from user earnings
        db.prepare("UPDATE users SET earnings = earnings - ? WHERE id = ?").run(amount, userId);
      })();

      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Tips / Gifts
  app.post("/api/tips", (req, res) => {
    const { senderId, receiverId, amount, message } = req.body;
    try {
      // In a real app, this would check a payment method, but here we'll assume it's a direct payment
      db.prepare("INSERT INTO tips (sender_id, receiver_id, amount, message, status) VALUES (?, ?, ?, ?, 'completed')").run(senderId, receiverId, amount, message);
      
      // Add to receiver's earnings
      db.prepare("UPDATE users SET earnings = earnings + ? WHERE id = ?").run(amount, receiverId);
      
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.get("/api/tips/:userId", (req, res) => {
    try {
      const tips = db.prepare(`
        SELECT t.*, u.name as sender_name, u.avatar_url as sender_avatar 
        FROM tips t 
        JOIN users u ON t.sender_id = u.id 
        WHERE t.receiver_id = ?
        ORDER BY t.created_at DESC
      `).all(req.params.userId);
      res.json(tips);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Gigs: Log View
  app.post("/api/gigs/:id/view", (req, res) => {
    const { viewer_id } = req.body;
    try {
      db.prepare("INSERT INTO gig_views (gig_id, viewer_id) VALUES (?, ?)").run(req.params.id, viewer_id || null);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Gigs: Analytics
  app.get("/api/seller/analytics/:sellerId", (req, res) => {
    const { sellerId } = req.params;
    try {
      const daily = db.prepare(`
        SELECT DATE(created_at) as date, COUNT(*) as views 
        FROM gig_views 
        WHERE gig_id IN (SELECT id FROM gigs WHERE seller_id = ?)
        AND created_at >= DATE('now', '-7 days')
        GROUP BY DATE(created_at)
      `).all(sellerId);

      const weekly = db.prepare(`
        SELECT STRFTIME('%Y-%W', created_at) as week, COUNT(*) as views 
        FROM gig_views 
        WHERE gig_id IN (SELECT id FROM gigs WHERE seller_id = ?)
        AND created_at >= DATE('now', '-1 month')
        GROUP BY week
      `).all(sellerId);

      const monthly = db.prepare(`
        SELECT STRFTIME('%Y-%m', created_at) as month, COUNT(*) as views 
        FROM gig_views 
        WHERE gig_id IN (SELECT id FROM gigs WHERE seller_id = ?)
        AND created_at >= DATE('now', '-1 year')
        GROUP BY month
      `).all(sellerId);

      const profileViews = db.prepare("SELECT COUNT(*) as count FROM profile_views WHERE seller_id = ?").get(sellerId) as any;
      const orders = db.prepare("SELECT COUNT(*) as count FROM orders WHERE seller_id = ? AND status = 'completed'").get(sellerId) as any;
      const earnings = db.prepare("SELECT SUM(amount) as total FROM orders WHERE seller_id = ? AND status = 'completed'").get(sellerId) as any;

      res.json({ 
        daily, 
        weekly, 
        monthly,
        profileViews: profileViews.count,
        orders: orders.count,
        earnings: earnings.total || 0
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Create Proposal
  app.post("/api/proposals", (req, res) => {
    const { requestId, sellerId, coverLetter, bidAmount } = req.body;
    const info = db.prepare("INSERT INTO proposals (request_id, seller_id, cover_letter, bid_amount) VALUES (?, ?, ?, ?)")
      .run(requestId, sellerId, coverLetter, bidAmount);
    res.json({ id: info.lastInsertRowid });
  });

  // Get Proposals
  app.get("/api/proposals", (req, res) => {
    const { requestId, sellerId } = req.query;
    let query = `
      SELECT p.*, u.name as seller_name, u.avatar_url as seller_avatar, u_f.payment_verified as finder_payment_verified
      FROM proposals p 
      JOIN users u ON p.seller_id = u.id 
      JOIN requests r ON p.request_id = r.id
      JOIN users u_f ON r.finder_id = u_f.id
      WHERE 1=1
    `;
    const params: any[] = [];

    if (requestId) {
      query += " AND p.request_id = ?";
      params.push(requestId);
    }
    if (sellerId) {
      query += " AND p.seller_id = ?";
      params.push(sellerId);
    }

    const proposals = db.prepare(query).all(params);
    res.json(proposals);
  });

  // Messages: Get History
  app.get("/api/messages/:userId/:otherId", (req, res) => {
    const { userId, otherId } = req.params;
    const messages = db.prepare(`
      SELECT * FROM messages 
      WHERE (sender_id = ? AND receiver_id = ?) 
      OR (sender_id = ? AND receiver_id = ?)
      ORDER BY created_at ASC
    `).all(userId, otherId, otherId, userId);
    res.json(messages);
  });

  // Messages: Get Chats List
  app.get("/api/messages/chats/:userId", (req, res) => {
    const { userId } = req.params;
    const chats = db.prepare(`
      SELECT DISTINCT u.id, u.name, u.avatar_url,
      (SELECT content FROM messages WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id) ORDER BY created_at DESC LIMIT 1) as last_message,
      (SELECT created_at FROM messages WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id) ORDER BY created_at DESC LIMIT 1) as last_message_time
      FROM users u
      JOIN messages m ON (m.sender_id = u.id OR m.receiver_id = u.id)
      WHERE (m.sender_id = ? OR m.receiver_id = ?) AND u.id != ?
    `).all(userId, userId, userId, userId, userId, userId, userId);
    res.json(chats);
  });

  // Messages: Send
  app.post("/api/messages", (req, res) => {
    const { senderId, receiverId, content } = req.body;
    
    // Safety restriction: Sellers cannot initiate contact with buyers
    const sender = db.prepare("SELECT role FROM users WHERE id = ?").get(senderId) as any;
    const receiver = db.prepare("SELECT role FROM users WHERE id = ?").get(receiverId) as any;

    if (sender?.role === 'seller' && receiver?.role === 'finder') {
      // Check if buyer has messaged first or has an order
      const hasPreviousMessage = db.prepare("SELECT id FROM messages WHERE sender_id = ? AND receiver_id = ?").get(receiverId, senderId);
      const hasActiveOrder = db.prepare("SELECT id FROM orders WHERE finder_id = ? AND seller_id = ?").get(receiverId, senderId);
      
      if (!hasPreviousMessage && !hasActiveOrder) {
        return res.status(403).json({ error: "For safety reasons, buyers must initiate contact first. You can only respond once a buyer has messaged you or placed an order." });
      }
    }

    const info = db.prepare("INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)")
      .run(senderId, receiverId, content);
    
    // Notify receiver via platform and simulated email
    db.prepare("INSERT INTO system_notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)").run(
      receiverId,
      "New Message",
      "You have received a new message on Amore.",
      "info"
    );
    console.log(`[SIMULATED EMAIL] To: ${receiverId}, Subject: New Message, Body: You have a new message on Amore.`);

    res.json({ id: info.lastInsertRowid });
  });

  // Escrow Logic: Create Order
  app.post("/api/orders", (req, res) => {
    const { finderId, sellerId, gigId, offerId, requestId, proposalId, amount, requirements, milestones } = req.body;
    
    const finder = db.prepare("SELECT role, subscription_tier, email FROM users WHERE id = ?").get(finderId) as any;
    const seller = db.prepare("SELECT role, email FROM users WHERE id = ?").get(sellerId) as any;

    if (finder.role === 'seller' && seller.role === 'seller') {
      return res.status(403).json({ error: "Service providers cannot order from other service providers." });
    }
    
    const finderFee = finder?.subscription_tier === 'black_card' ? 0 : amount * 0.05; // 0% for Black Card, 5% for others
    
    const platformFee = amount * 0.20; // 20% Platform Fee from seller
    const totalPaid = amount + finderFee;
    
    const info = db.prepare(`
      INSERT INTO orders (finder_id, seller_id, gig_id, offer_id, request_id, proposal_id, amount, finder_fee, platform_fee, total_paid, requirements, status) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(finderId, sellerId, gigId, offerId, requestId, proposalId, amount, finderFee, platformFee, totalPaid, JSON.stringify(requirements || {}), 'pending');
    
    const orderId = info.lastInsertRowid;

    if (milestones && Array.isArray(milestones)) {
      const stmt = db.prepare("INSERT INTO milestones (order_id, title, description, amount) VALUES (?, ?, ?, ?)");
      for (const m of milestones) {
        stmt.run(orderId, m.title, m.description, m.amount);
      }
    }

    // Notifications
    db.prepare("INSERT INTO system_notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)").run(
      sellerId,
      "New Order Received",
      `A new order for $${amount} has been placed. Please accept it into escrow.`,
      "info"
    );
    console.log(`[SIMULATED EMAIL] To: ${seller.email}, Subject: New Order on Amore, Body: You have a new order for $${amount}.`);
    
    res.json({ id: orderId, finderFee, platformFee, totalPaid });
  });

  // Get Orders
  app.get("/api/orders", (req, res) => {
    const { finderId, sellerId } = req.query;
    let query = "SELECT o.*, u_f.name as finder_name, u_s.name as seller_name, g.title as gig_title, r.title as request_title FROM orders o JOIN users u_f ON o.finder_id = u_f.id JOIN users u_s ON o.seller_id = u_s.id LEFT JOIN gigs g ON o.gig_id = g.id LEFT JOIN requests r ON o.request_id = r.id WHERE 1=1";
    const params: any[] = [];

    if (finderId) {
      query += " AND o.finder_id = ?";
      params.push(finderId);
    }
    if (sellerId) {
      query += " AND o.seller_id = ?";
      params.push(sellerId);
    }

    const orders = db.prepare(query).all(params);
    res.json(orders);
  });

  app.get("/api/orders/:id", (req, res) => {
    try {
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
      if (!order) return res.status(404).json({ error: "Order not found" });
      res.json(order);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.put("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    try {
      db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
      
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id) as any;
      const notification = {
        type: "status_update",
        message: `Order status updated to ${status}`,
        orderId: order.id,
        status
      };
      broadcastToUser(order.finder_id, notification);
      broadcastToUser(order.seller_id, notification);

      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Stripe Connect: Create Account
  app.post("/api/stripe/connect", async (req, res) => {
    const { userId } = req.body;
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: "Stripe not configured" });

    try {
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as any;
      let accountId = user.stripe_account_id;

      if (!accountId) {
        const account = await stripe.accounts.create({
          type: 'express',
          email: user.email,
          capabilities: {
            card_payments: { requested: true },
            transfers: { requested: true },
          },
        });
        accountId = account.id;
        db.prepare("UPDATE users SET stripe_account_id = ? WHERE id = ?").run(accountId, userId);
      }

      const accountLink = await stripe.accountLinks.create({
        account: accountId,
        refresh_url: `${process.env.APP_URL}/dashboard?tab=earnings`,
        return_url: `${process.env.APP_URL}/dashboard?tab=earnings`,
        type: 'account_onboarding',
      });

      res.json({ url: accountLink.url });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Subscriptions: Checkout
  app.post("/api/subscriptions/checkout", async (req, res) => {
    const { userId, tier } = req.body;
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: "Stripe not configured" });

    try {
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as any;
      
      // For demo purposes, we'll use a fixed price ID or just simulate it
      // In a real app, you'd have a price ID from Stripe dashboard
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Amore Black Card Membership',
              description: 'Zero finder fees, priority access, and AI Concierge',
            },
            unit_amount: 9900, // $99.00
            recurring: { interval: 'month' },
          },
          quantity: 1,
        }],
        mode: 'subscription',
        success_url: `${process.env.APP_URL}/dashboard?subscription=success`,
        cancel_url: `${process.env.APP_URL}/membership`,
        client_reference_id: userId.toString(),
        customer_email: user.email,
      });

      res.json({ url: session.url });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Subscriptions: Direct Update (for demo/testing)
  app.post("/api/subscriptions/simulate-success", (req, res) => {
    const { userId, tier } = req.body;
    db.prepare("UPDATE users SET subscription_tier = ? WHERE id = ?").run(tier, userId);
    res.json({ success: true, tier });
  });
  app.get("/api/stripe/account-status/:userId", async (req, res) => {
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: "Stripe not configured" });

    try {
      const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.userId) as any;
      if (!user.stripe_account_id) return res.json({ complete: false });

      const account = await stripe.accounts.retrieve(user.stripe_account_id);
      const complete = account.details_submitted;
      if (complete) {
        db.prepare("UPDATE users SET stripe_onboarding_complete = 1 WHERE id = ?").run(req.params.userId);
      }
      res.json({ complete });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Stripe: Create Payment Intent
  app.post("/api/stripe/create-payment-intent", async (req, res) => {
    const { amount, orderId } = req.body;
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: "Stripe not configured" });

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency: 'usd',
        metadata: { orderId },
        automatic_payment_methods: { enabled: true },
      });

      db.prepare("UPDATE orders SET stripe_payment_intent_id = ? WHERE id = ?").run(paymentIntent.id, orderId);

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Stripe Identity: Create Verification Session
  app.post("/api/stripe/create-verification-session", async (req, res) => {
    const { userId } = req.body;
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: "Stripe not configured" });

    try {
      const session = await stripe.identity.verificationSessions.create({
        type: 'document',
        metadata: { userId },
      });

      res.json({ 
        url: session.url,
        client_secret: session.client_secret,
        id: session.id
      });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Stripe Identity: Check Status
  app.get("/api/stripe/verification-status/:userId", async (req, res) => {
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ error: "Stripe not configured" });

    try {
      // In a real app, we'd store the session ID in the DB. 
      // For this demo, we'll list recent sessions for this user metadata.
      const sessions = await stripe.identity.verificationSessions.list({
        limit: 1,
      });
      
      // Filter by metadata in memory for simplicity in this demo
      const userSession = sessions.data.find(s => s.metadata.userId === req.params.userId);
      
      if (userSession && userSession.status === 'verified') {
        db.prepare("UPDATE users SET status = 'active', verification_tier = 'pro' WHERE id = ?").run(req.params.userId);
        return res.json({ status: 'verified', tier: 'pro' });
      }

      res.json({ status: userSession?.status || 'none' });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // User: Flag for disloyalty
  app.post("/api/users/:id/flag", (req, res) => {
    const { reason } = req.body;
    const userId = req.params.id;
    try {
      const user = db.prepare("SELECT flag_count, last_flag_date FROM users WHERE id = ?").get(userId) as any;
      if (!user) return res.status(404).json({ error: "User not found" });

      let newCount = (user.flag_count || 0) + 1;
      
      // Reset count if it's a new month (simplified: if last_flag_date is > 30 days ago)
      if (user.last_flag_date) {
        const lastDate = new Date(user.last_flag_date);
        const now = new Date();
        if (lastDate.getMonth() !== now.getMonth() || lastDate.getFullYear() !== now.getFullYear()) {
          newCount = 1;
        }
      }

      db.prepare("UPDATE users SET flag_count = ?, last_flag_date = CURRENT_TIMESTAMP WHERE id = ?").run(newCount, userId);

      // Create notification
      db.prepare("INSERT INTO system_notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)")
        .run(userId, "Account Flagged", `Your account has been flagged for a potential policy violation: ${reason}. You have ${newCount}/3 flags this month.`, "warning");

      if (newCount >= 3) {
        db.prepare("UPDATE users SET status = 'restricted' WHERE id = ?").run(userId);
        db.prepare("INSERT INTO system_notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)")
          .run(userId, "Account Restricted", "Your account has been restricted due to multiple policy violations. Please contact support.", "restriction");
      }

      res.json({ success: true, flagCount: newCount, restricted: newCount >= 3 });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Notifications: Get for User
  app.get("/api/notifications/:userId", (req, res) => {
    try {
      const notifications = db.prepare("SELECT * FROM system_notifications WHERE user_id = ? ORDER BY created_at DESC").all(req.params.userId);
      res.json(notifications);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Safety: Log Event
  app.post("/api/safety/log", (req, res) => {
    const { orderId, userId, type, lat, lng } = req.body;
    try {
      const info = db.prepare("INSERT INTO safety_logs (order_id, user_id, type, lat, lng) VALUES (?, ?, ?, ?, ?)")
        .run(orderId, userId, type, lat, lng);
      
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as any;
      const otherUserId = userId === order.finder_id ? order.seller_id : order.finder_id;
      
      if (type === 'panic') {
        broadcastToUser(otherUserId, {
          type: "panic_alert",
          message: "A panic alert has been triggered by the other party.",
          orderId,
          lat,
          lng
        });
        // In a real app, we'd also alert a safety team/emergency contacts
      }

      res.json({ id: info.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Safety: Set Safe-word
  app.put("/api/orders/:id/safe-word", (req, res) => {
    const { safeWord } = req.body;
    try {
      db.prepare("UPDATE orders SET safe_word = ? WHERE id = ?").run(safeWord, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Safety: Get Logs
  app.get("/api/safety/logs/:orderId", (req, res) => {
    const logs = db.prepare("SELECT * FROM safety_logs WHERE order_id = ? ORDER BY created_at DESC").all(req.params.orderId);
    res.json(logs);
  });

  // Orders: Get active order between two users
  app.get("/api/orders/active/:user1/:user2", (req, res) => {
    const { user1, user2 } = req.params;
    const order = db.prepare(`
      SELECT * FROM orders 
      WHERE status = 'active' 
      AND ((finder_id = ? AND seller_id = ?) OR (finder_id = ? AND seller_id = ?))
      ORDER BY created_at DESC LIMIT 1
    `).get(user1, user2, user2, user1);
    res.json(order || null);
  });

  // Milestones: Create
  app.post("/api/milestones", (req, res) => {
    const { orderId, title, description, amount } = req.body;
    try {
      const info = db.prepare("INSERT INTO milestones (order_id, title, description, amount) VALUES (?, ?, ?, ?)")
        .run(orderId, title, description, amount);
      res.json({ id: info.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Milestones: Get for Order
  app.get("/api/orders/:id/milestones", (req, res) => {
    const milestones = db.prepare("SELECT * FROM milestones WHERE order_id = ?").all(req.params.id);
    res.json(milestones);
  });

  // Milestones: Submit Work
  app.post("/api/milestones/:id/submit", (req, res) => {
    try {
      db.prepare("UPDATE milestones SET status = 'submitted' WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Milestones: Approve & Release Funds
  app.post("/api/milestones/:id/approve", async (req, res) => {
    const stripe = getStripe();
    try {
      const milestone = db.prepare("SELECT * FROM milestones WHERE id = ?").get(req.params.id) as any;
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(milestone.order_id) as any;
      const seller = db.prepare("SELECT * FROM users WHERE id = ?").get(order.seller_id) as any;

      if (stripe && seller.stripe_account_id && seller.stripe_onboarding_complete) {
        // Real transfer
        const transferAmount = Math.round(milestone.amount * 0.8 * 100); // 20% platform fee
        await stripe.transfers.create({
          amount: transferAmount,
          currency: 'usd',
          destination: seller.stripe_account_id,
          description: `Payout for milestone: ${milestone.title}`,
        });
      }

      db.prepare("UPDATE milestones SET status = 'approved' WHERE id = ?").run(req.params.id);
      
      // Update seller earnings (Available Balance)
      db.prepare("UPDATE users SET earnings = earnings + ? WHERE id = ?").run(milestone.amount * 0.8, seller.id);
      
      // Check if all milestones are approved to complete the order
      const allMilestones = db.prepare("SELECT status FROM milestones WHERE order_id = ?").all(order.id) as any[];
      if (allMilestones.every(m => m.status === 'approved')) {
        db.prepare("UPDATE orders SET status = 'completed' WHERE id = ?").run(order.id);
      }

      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Disputes: Create
  app.post("/api/disputes", (req, res) => {
    const { orderId, milestoneId, initiatorId, reason } = req.body;
    try {
      const info = db.prepare("INSERT INTO disputes (order_id, milestone_id, initiator_id, reason) VALUES (?, ?, ?, ?)")
        .run(orderId, milestoneId, initiatorId, reason);
      
      if (milestoneId) {
        db.prepare("UPDATE milestones SET status = 'disputed' WHERE id = ?").run(milestoneId);
      }
      db.prepare("UPDATE orders SET status = 'disputed' WHERE id = ?").run(orderId);
      
      res.json({ id: info.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Support: Create Ticket
  app.post("/api/support/tickets", (req, res) => {
    const { userId, subject, message, priority } = req.body;
    try {
      const info = db.prepare("INSERT INTO support_tickets (user_id, subject, message, priority) VALUES (?, ?, ?, ?)")
        .run(userId, subject, message, priority || 'medium');
      res.json({ id: info.lastInsertRowid });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Support: Get User's Tickets
  app.get("/api/support/tickets/:userId", (req, res) => {
    try {
      const tickets = db.prepare("SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC").all(req.params.userId);
      res.json(tickets);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Support: Get Ticket Details & Messages
  app.get("/api/support/ticket-details/:id", (req, res) => {
    try {
      const ticket = db.prepare("SELECT * FROM support_tickets WHERE id = ?").get(req.params.id);
      const messages = db.prepare("SELECT * FROM ticket_messages WHERE ticket_id = ? ORDER BY created_at ASC").all(req.params.id);
      res.json({ ticket, messages });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Support: Add Message to Ticket
  app.post("/api/support/tickets/:id/messages", (req, res) => {
    const { senderId, message, isAdmin } = req.body;
    try {
      db.prepare("INSERT INTO ticket_messages (ticket_id, sender_id, message, is_admin) VALUES (?, ?, ?, ?)")
        .run(req.params.id, senderId, message, isAdmin ? 1 : 0);
      
      // If admin replied, update ticket status to 'in_progress'
      if (isAdmin) {
        db.prepare("UPDATE support_tickets SET status = 'in_progress' WHERE id = ?").run(req.params.id);
      }
      
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Admin: Get All Tickets
  app.get("/api/admin/support/tickets", (req, res) => {
    try {
      const tickets = db.prepare(`
        SELECT t.*, u.name as user_name, u.email as user_email 
        FROM support_tickets t 
        JOIN users u ON t.user_id = u.id 
        ORDER BY 
          CASE WHEN t.status = 'open' THEN 1 WHEN t.status = 'in_progress' THEN 2 ELSE 3 END,
          t.created_at DESC
      `).all();
      res.json(tickets);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Admin: Update Ticket
  app.put("/api/admin/support/tickets/:id", (req, res) => {
    const { status, priority } = req.body;
    try {
      db.prepare("UPDATE support_tickets SET status = ?, priority = ? WHERE id = ?")
        .run(status, priority, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // AI Support Agent
  app.post("/api/ai/support", async (req, res) => {
    const { query, userContext } = req.body;
    try {
      const response = await aiService.handleSupportQuery(query, userContext);
      res.json({ response });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Admin: Get Stats
  app.post("/api/withdrawals", (req, res) => {
    const { userId, amount, method, details } = req.body;
    try {
      // Check if user has enough balance
      const user = db.prepare("SELECT earnings FROM users WHERE id = ?").get(userId) as any;
      if (!user || user.earnings < amount) {
        return res.status(400).json({ error: "Insufficient balance" });
      }

      const info = db.prepare("INSERT INTO withdrawals (user_id, amount, method, details) VALUES (?, ?, ?, ?)")
        .run(userId, amount, method, JSON.stringify(details));
      
      // Deduct earnings immediately (or mark as pending)
      db.prepare("UPDATE users SET earnings = earnings - ? WHERE id = ?").run(amount, userId);

      res.json({ id: info.lastInsertRowid });
    } catch (e) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  app.get("/api/withdrawals/:userId", (req, res) => {
    const withdrawals = db.prepare("SELECT * FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC").all(req.params.userId);
    res.json(withdrawals);
  });

  app.get("/api/admin/withdrawals", (req, res) => {
    const withdrawals = db.prepare(`
      SELECT w.*, u.name as user_name, u.email as user_email
      FROM withdrawals w
      JOIN users u ON w.user_id = u.id
      ORDER BY w.created_at DESC
    `).all();
    res.json(withdrawals);
  });

  app.post("/api/admin/withdrawals/:id/process", (req, res) => {
    const { status } = req.body; // 'approved', 'rejected', 'completed'
    try {
      const withdrawal = db.prepare("SELECT * FROM withdrawals WHERE id = ?").get(req.params.id) as any;
      if (!withdrawal) return res.status(404).json({ error: "Withdrawal not found" });

      db.prepare("UPDATE withdrawals SET status = ?, processed_at = CURRENT_TIMESTAMP WHERE id = ?").run(status, req.params.id);

      // If rejected, refund the earnings
      if (status === 'rejected') {
        db.prepare("UPDATE users SET earnings = earnings + ? WHERE id = ?").run(withdrawal.amount, withdrawal.user_id);
      }

      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: (e as Error).message });
    }
  });

  app.get("/api/admin/stats", (req, res) => {
    const totalUsers = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
    const totalEscrow = db.prepare("SELECT SUM(amount) as total FROM orders").get() as any;
    const platformFees = (totalEscrow.total || 0) * 0.2;
    const openDisputes = db.prepare("SELECT COUNT(*) as count FROM disputes WHERE status = 'open'").get() as any;

    res.json({
      totalUsers: totalUsers.count,
      escrowVolume: totalEscrow.total || 0,
      platformFees: platformFees,
      openDisputes: openDisputes.count
    });
  });

  // Admin: Get Pending Sellers
  app.get("/api/admin/pending-sellers", (req, res) => {
    const sellers = db.prepare("SELECT * FROM users WHERE role = 'seller' AND status = 'pending_verification'").all();
    res.json(sellers);
  });

  // Admin: Verify Seller
  app.post("/api/admin/verify-seller", (req, res) => {
    const { userId, status, verificationTier } = req.body; // status: 'active' or 'rejected'
    db.prepare("UPDATE users SET status = ?, verification_tier = ? WHERE id = ?").run(status, verificationTier || 'standard', userId);
    res.json({ success: true });
  });

  // Reviews: Create
  app.post("/api/reviews", (req, res) => {
    const { orderId, reviewerId, revieweeId, rating, comment, videoUrl } = req.body;
    try {
      db.prepare("INSERT INTO reviews (order_id, reviewer_id, reviewee_id, rating, comment, video_url) VALUES (?, ?, ?, ?, ?, ?)")
        .run(orderId, reviewerId, revieweeId, rating, comment, videoUrl || null);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Reviews: Get for User
  app.get("/api/reviews/:userId", (req, res) => {
    const reviews = db.prepare(`
      SELECT r.*, u.name as reviewer_name, u.avatar_url as reviewer_avatar 
      FROM reviews r 
      JOIN users u ON r.reviewer_id = u.id 
      WHERE r.reviewee_id = ?
    `).all(req.params.userId);
    res.json(reviews);
  });

  // Admin: Get Disputes
  app.get("/api/admin/disputes", (req, res) => {
    const disputes = db.prepare(`
      SELECT d.*, o.amount as order_amount, m.title as milestone_title, m.amount as milestone_amount,
             u.name as initiator_name
      FROM disputes d
      JOIN orders o ON d.order_id = o.id
      LEFT JOIN milestones m ON d.milestone_id = m.id
      JOIN users u ON d.initiator_id = u.id
      WHERE d.status = 'open'
    `).all();
    res.json(disputes);
  });

  // Trust Score Helper
  const updateTrustScore = (userId: number, amount: number, reason: string) => {
    try {
      db.prepare("INSERT INTO trust_events (user_id, change_amount, reason) VALUES (?, ?, ?)").run(userId, amount, reason);
      db.prepare("UPDATE users SET trust_score = trust_score + ? WHERE id = ?").run(amount, userId);
      
      // Update verification level based on score
      const user = db.prepare("SELECT trust_score FROM users WHERE id = ?").get(userId) as any;
      let level = 'unverified';
      if (user.trust_score >= 900) level = 'black';
      else if (user.trust_score >= 800) level = 'gold';
      else if (user.trust_score >= 700) level = 'silver';
      else if (user.trust_score >= 600) level = 'basic';
      
      db.prepare("UPDATE users SET verification_level = ? WHERE id = ?").run(level, userId);
    } catch (e) {
      console.error("Failed to update trust score:", e);
    }
  };

  // Verification: Submit Request
  app.post("/api/verification/request", (req, res) => {
    const { userId, type, documentUrl, notes } = req.body;
    try {
      db.prepare("INSERT INTO verification_requests (user_id, type, document_url, notes) VALUES (?, ?, ?, ?)")
        .run(userId, type, documentUrl, notes || null);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Admin: Get Verification Requests
  app.get("/api/admin/verification-requests", (req, res) => {
    try {
      const requests = db.prepare(`
        SELECT vr.*, u.name as user_name, u.email as user_email, u.verification_level
        FROM verification_requests vr
        JOIN users u ON vr.user_id = u.id
        WHERE vr.status = 'pending'
        ORDER BY vr.created_at DESC
      `).all();
      res.json(requests);
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Admin: Approve Verification Request
  app.post("/api/admin/verification-requests/:id/approve", (req, res) => {
    const { id } = req.params;
    try {
      const request = db.prepare("SELECT * FROM verification_requests WHERE id = ?").get(id) as any;
      if (!request) throw new Error("Request not found");

      db.prepare("UPDATE verification_requests SET status = 'approved' WHERE id = ?").run(id);
      
      let trustBoost = 50;
      let reason = `Approved ${request.type} verification`;
      
      if (request.type === 'identity') {
        db.prepare("UPDATE users SET identity_verified = 1 WHERE id = ?").run(request.user_id);
        trustBoost = 100;
      } else if (request.type === 'funds') {
        db.prepare("UPDATE users SET proof_of_funds_verified = 1 WHERE id = ?").run(request.user_id);
        trustBoost = 150;
      }

      updateTrustScore(request.user_id, trustBoost, reason);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Admin: Reject Verification Request
  app.post("/api/admin/verification-requests/:id/reject", (req, res) => {
    const { id } = req.params;
    const { notes } = req.body;
    try {
      db.prepare("UPDATE verification_requests SET status = 'rejected', notes = ? WHERE id = ?").run(notes, id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Trust: Get Score and Events
  app.get("/api/trust/score/:userId", (req, res) => {
    try {
      const user = db.prepare("SELECT trust_score, verification_level, identity_verified, proof_of_funds_verified FROM users WHERE id = ?").get(req.params.userId) as any;
      const events = db.prepare("SELECT * FROM trust_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 10").all(req.params.userId);
      res.json({ user, events });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // AI: Safety Scan
  app.post("/api/ai/safety-scan", async (req, res) => {
    const { text, senderRole } = req.body;
    try {
      const result = await aiService.scanMessageForSafety(text, senderRole);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer });

  const clients = new Map<number, WebSocket>();

  const broadcastToUser = (userId: number, data: any) => {
    const client = clients.get(userId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  };

  const broadcastToAll = (data: any) => {
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  };

  const broadcastPresence = () => {
    const onlineUsers = Array.from(clients.keys());
    const presenceData = { type: "presence", onlineUsers };
    clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(presenceData));
      }
    });
  };

  wss.on("connection", (ws) => {
    let currentUserId: number | null = null;

    ws.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type === "auth") {
          currentUserId = message.userId;
          clients.set(message.userId, ws);
          broadcastPresence();
        } else if (message.type === "chat") {
          const { senderId, receiverId, content, isEncrypted, contentType } = message;
          const info = db.prepare("INSERT INTO messages (sender_id, receiver_id, content, is_encrypted, content_type) VALUES (?, ?, ?, ?, ?)")
            .run(senderId, receiverId, content, isEncrypted ? 1 : 0, contentType || 'text');
          
          const savedMsg = db.prepare("SELECT * FROM messages WHERE id = ?").get(info.lastInsertRowid);

          broadcastToUser(receiverId, { type: "chat", message: savedMsg });
          ws.send(JSON.stringify({ type: "chat", message: savedMsg }));
        } else if (message.type === "typing") {
          const { senderId, receiverId, isTyping } = message;
          broadcastToUser(receiverId, { type: "typing", senderId, isTyping });
        } else if (message.type === "call_request") {
          const { senderId, receiverId, senderName } = message;
          broadcastToUser(receiverId, { type: "call_request", senderId, senderName });
        } else if (message.type === "call_response") {
          const { senderId, receiverId, accepted } = message;
          broadcastToUser(receiverId, { type: "call_response", senderId, accepted });
        } else if (message.type === "call_signal") {
          const { senderId, receiverId, signal } = message;
          broadcastToUser(receiverId, { type: "call_signal", senderId, signal });
        }
      } catch (e) {
        console.error("WS Error:", e);
      }
    });

    ws.on("close", () => {
      if (currentUserId !== null) {
        clients.delete(currentUserId);
        broadcastPresence();
      }
    });
  });

  // Admin: Resolve Dispute
  app.post("/api/admin/resolve-dispute", (req, res) => {
    const { disputeId, resolution, winnerId } = req.body;
    try {
      const dispute = db.prepare("SELECT * FROM disputes WHERE id = ?").get(disputeId) as any;
      const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(dispute.order_id) as any;
      
      db.prepare("UPDATE disputes SET status = 'resolved', resolution = ? WHERE id = ?").run(resolution, disputeId);
      
      if (dispute.milestone_id) {
        db.prepare("UPDATE milestones SET status = 'approved' WHERE id = ?").run(dispute.milestone_id);
      }
      db.prepare("UPDATE orders SET status = 'active' WHERE id = ?").run(dispute.order_id);
      
      // Notify both parties
      const notification = {
        type: "status_update",
        message: `Dispute resolved: ${resolution}`,
        orderId: dispute.order_id
      };
      broadcastToUser(order.finder_id, notification);
      broadcastToUser(order.seller_id, notification);
      
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Vite middleware for development (with automatic fallback if dist folder is missing in workspace or forced via VITE_DEV)
  const distPath = path.join(process.cwd(), "dist");
  const useVite = process.env.VITE_DEV === "true" || process.env.NODE_ENV !== "production" || !fs.existsSync(distPath) || !fs.existsSync(path.join(distPath, "index.html"));

  if (useVite) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    
    // Auto-complete delivered orders after 14 days
    setInterval(() => {
      try {
        const expiredOrders = db.prepare(`
          SELECT id, amount, seller_id 
          FROM orders 
          WHERE status = 'delivered' 
          AND auto_complete_at <= CURRENT_TIMESTAMP
        `).all() as any[];

        for (const order of expiredOrders) {
          db.transaction(() => {
            db.prepare("UPDATE orders SET status = 'completed' WHERE id = ?").run(order.id);
            db.prepare("UPDATE users SET earnings = earnings + ? WHERE id = ?").run(order.amount, order.seller_id);
            
            db.prepare("INSERT INTO system_notifications (user_id, title, message, type) VALUES (?, ?, ?, ?)").run(
              order.seller_id,
              "Order Auto-Completed",
              "An order was automatically completed as the 14-day review period expired. Funds have been released.",
              "info"
            );
          })();
        }
      } catch (e) {
        console.error("Auto-completion error:", e);
      }
    }, 1000 * 60 * 60); // Check every hour
  });
}

startServer();
