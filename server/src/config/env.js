import "dotenv/config";
import { randomBytes } from "node:crypto";

// JWT_SECRET should be set in production. Without it a per-process random
// secret is used, so sessions reset on restart/cold start (demo-safe,
// never a hardcoded secret in the repo).
export const config = {
  port: Number(process.env.PORT || 4000),
  mongoUri: process.env.MONGODB_URI || "",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  isProduction: process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL),
  jwtSecret: process.env.JWT_SECRET || randomBytes(32).toString("hex"),
  seedDemoAccounts: process.env.SEED_DEMO_ACCOUNTS !== "false",
  demoAdminEmail: process.env.DEMO_ADMIN_EMAIL || "admin@leadloop.demo",
  demoAdminPassword: process.env.DEMO_ADMIN_PASSWORD || "LeadLoopAdmin123!",
  demoStaffEmail: process.env.DEMO_STAFF_EMAIL || "staff@leadloop.demo",
  demoStaffPassword: process.env.DEMO_STAFF_PASSWORD || "LeadLoopStaff123!",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.0-flash",
};
