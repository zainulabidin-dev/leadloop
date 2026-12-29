import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { publicUser } from "../services/authService.js";

// Session = signed JWT in an httpOnly cookie (SameSite=Lax, Secure in prod).
export const SESSION_COOKIE = "leadloop_session";
export const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000;

const cookieOptions = () => ({
  httpOnly: true, sameSite: "lax", secure: config.isProduction,
  path: "/", maxAge: SESSION_MAX_AGE_MS,
});
export function setSessionCookie(res, user) {
  const token = jwt.sign({ sub: user.id, email: user.email, role: user.role }, config.jwtSecret,
    { expiresIn: Math.floor(SESSION_MAX_AGE_MS / 1000) });
  res.cookie(SESSION_COOKIE, token, cookieOptions());
}
export function clearSessionCookie(res) {
  const { maxAge, ...options } = cookieOptions();
  res.clearCookie(SESSION_COOKIE, options);
}
function readCookie(req, name) {
  for (const part of (req.headers?.cookie || "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > -1 && part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return null;
}
export function resolveSessionUser(req, authService) {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = authService.getById(payload.sub);
    return user ? publicUser(user) : null;
  } catch { return null; }
}
export const requireAuth = (authService) => (req, res, next) => {
  req.user = resolveSessionUser(req, authService);
  if (!req.user) return res.status(401).json({ error: "Sign in required." });
  next();
};
export const optionalAuth = (authService) => (req, res, next) => {
  req.user = resolveSessionUser(req, authService);
  next();
};
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: "Sign in required." });
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: `This action requires the ${roles.join(" or ")} role.` });
  next();
};
// Stricter limiter for credential endpoints: 10 attempts / 10 min / IP+email.
export function loginRateLimit({ windowMs = 10 * 60 * 1000, max = 10 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const key = `${req.ip || "unknown"}:${String(req.body?.email || "").toLowerCase()}`;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return res.status(429).json({ error: "Too many sign-in attempts. Please wait a few minutes." });
    recent.push(now); hits.set(key, recent); next();
  };
}
