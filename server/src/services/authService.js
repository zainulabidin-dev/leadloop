import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { config } from "../config/env.js";

// Auth: bcrypt-hashed passwords + role-based access ("admin" / "staff").
// Users live in memory (seeded labelled demo accounts, self-registered
// accounts reset on restart / serverless cold start) — a documented demo
// limitation. Production moves users into MongoDB beside the leads.
const ROUNDS = 10;
const DUMMY_HASH = bcrypt.hashSync("leadloop-dummy-password", ROUNDS);

export function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
}
function fail(status, message) { const e = new Error(message); e.status = status; return e; }

export class AuthService {
  constructor({ seedDemoAccounts = config.seedDemoAccounts } = {}) {
    this.users = new Map();
    this.byEmail = new Map();
    if (seedDemoAccounts) {
      this.#insert({ name: "Demo Admin", email: config.demoAdminEmail, password: config.demoAdminPassword, role: "admin", demo: true });
      this.#insert({ name: "Demo Staff", email: config.demoStaffEmail, password: config.demoStaffPassword, role: "staff", demo: true });
    }
  }
  #insert({ name, email, password, role, demo = false }) {
    const now = new Date().toISOString();
    const user = { id: randomUUID(), name, email: email.trim().toLowerCase(), passwordHash: bcrypt.hashSync(password, ROUNDS), role, demo, createdAt: now, updatedAt: now };
    this.users.set(user.id, user);
    this.byEmail.set(user.email, user.id);
    return user;
  }
  getById(id) { return this.users.get(id) || null; }
  getByEmail(email) {
    const id = this.byEmail.get(String(email || "").trim().toLowerCase());
    return id ? this.users.get(id) : null;
  }
  async register(input = {}, actor = null) {
    const name = String(input.name || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const password = String(input.password || "");
    const role = input.role === "admin" ? "admin" : "staff";
    if (!name) throw fail(422, "Name is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail(422, "Enter a valid email address.");
    if (password.length < 8) throw fail(422, "Password must be at least 8 characters.");
    if (role === "admin" && actor?.role !== "admin") throw fail(403, "Only an admin can create an admin account.");
    if (this.getByEmail(email)) throw fail(409, "An account with that email already exists.");
    return publicUser(this.#insert({ name, email, password, role: actor?.role === "admin" ? role : "staff" }));
  }
  async login(input = {}) {
    const email = String(input.email || "").trim().toLowerCase();
    const password = String(input.password || "");
    if (!email || !password) throw fail(422, "Email and password are required.");
    const user = this.getByEmail(email);
    const matches = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
    if (!user || !matches) throw fail(401, "Invalid email or password.");
    return publicUser(user);
  }
}
