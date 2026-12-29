import express from "express";
import cors from "cors";
import { config } from "./config/env.js";
import { STAGES, SOURCES } from "./services/leadService.js";
import { AuthService } from "./services/authService.js";
import { explainScore } from "./services/aiExplainService.js";
import { securityHeaders, writeRateLimit } from "./middleware/security.js";
import { requireAuth, requireRole, optionalAuth, loginRateLimit, setSessionCookie, clearSessionCookie } from "./middleware/auth.js";

export function createApp(service, authService = new AuthService()) {
  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use("/api", writeRateLimit());
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  const wrap = (fn) => async (req, res) => {
    try { res.json(await fn(req, res)); }
    catch (e) { res.status(e.status || 500).json({ error: e.message || "Something went wrong." }); }
  };
  const auth = requireAuth(authService);

  app.get("/api/health", wrap(async () => ({ ok: true, service: "leadloop", aiExplanation: config.geminiApiKey ? "gemini" : "labelled-fallback" })));
  app.get("/api/meta", wrap(async () => ({ stages: STAGES, sources: SOURCES })));

  // --- Auth ---
  app.post("/api/auth/register", loginRateLimit(), optionalAuth(authService), wrap(async (req, res) => {
    const user = await authService.register(req.body || {}, req.user);
    if (!req.user) setSessionCookie(res, user);
    return { user };
  }));
  app.post("/api/auth/login", loginRateLimit(), wrap(async (req, res) => {
    const user = await authService.login(req.body || {});
    setSessionCookie(res, user);
    return { user };
  }));
  app.post("/api/auth/logout", wrap(async (req, res) => { clearSessionCookie(res); return { ok: true }; }));
  app.get("/api/auth/me", auth, wrap(async (req) => ({ user: req.user })));

  // --- CRM (all lead data requires sign-in; delete is admin-only) ---
  app.get("/api/leads", auth, wrap((req) => service.list(req.query)));
  app.post("/api/leads", auth, wrap((req) => service.create(req.body || {})));
  app.patch("/api/leads/:id", auth, wrap((req) => service.update(req.params.id, req.body || {})));
  app.post("/api/leads/:id/notes", auth, wrap((req) => service.addNote(req.params.id, req.body?.text)));
  app.get("/api/leads/:id/score", auth, wrap((req) => service.score(req.params.id)));
  app.post("/api/leads/:id/score/explain", auth, wrap(async (req) => {
    const { lead, scoring } = await service.score(req.params.id);
    return { scoring, explanation: await explainScore(lead, scoring) };
  }));
  app.delete("/api/leads/:id", auth, requireRole("admin"), wrap((req) => service.remove(req.params.id)));
  app.get("/api/stats", auth, wrap(() => service.stats()));

  app.use((req, res) => res.status(404).json({ error: "Not found." }));
  return app;
}
