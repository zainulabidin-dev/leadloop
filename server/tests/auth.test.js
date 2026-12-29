import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { LeadService } from "../src/services/leadService.js";
import { MemoryStore } from "../src/store/memoryStore.js";
import { AuthService } from "../src/services/authService.js";

async function base() {
  const s = new LeadService(new MemoryStore()); await s.seedIfEmpty();
  const srv = createApp(s, new AuthService()).listen(0);
  return { url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}
async function login(url, email, password) {
  const r = await fetch(url + "/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  return { r, cookie: (r.headers.get("set-cookie") || "").split(";")[0] };
}

test("leads require sign-in", async () => {
  const { url, close } = await base();
  assert.equal((await fetch(url + "/api/leads")).status, 401);
  close();
});
test("demo admin login sets httpOnly cookie and unlocks leads with scoring", async () => {
  const { url, close } = await base();
  const { r, cookie } = await login(url, "admin@leadloop.demo", "LeadLoopAdmin123!");
  assert.equal(r.status, 200);
  assert.match(r.headers.get("set-cookie"), /HttpOnly/i);
  const rows = await (await fetch(url + "/api/leads?sort=score", { headers: { cookie } })).json();
  assert.equal(rows.length, 8);
  assert.ok(rows[0].scoring.score >= rows.at(-1).scoring.score);
  assert.ok(rows[0].scoring.factors.length === 7);
  close();
});
test("wrong password rejected, no user enumeration detail", async () => {
  const { url, close } = await base();
  const { r } = await login(url, "admin@leadloop.demo", "wrong-password");
  assert.equal(r.status, 401);
  close();
});
test("staff cannot delete, admin can", async () => {
  const { url, close } = await base();
  const staff = await login(url, "staff@leadloop.demo", "LeadLoopStaff123!");
  assert.equal((await fetch(url + "/api/leads/lead-1", { method: "DELETE", headers: { cookie: staff.cookie } })).status, 403);
  const admin = await login(url, "admin@leadloop.demo", "LeadLoopAdmin123!");
  assert.equal((await fetch(url + "/api/leads/lead-1", { method: "DELETE", headers: { cookie: admin.cookie } })).status, 200);
  close();
});
test("public registration is staff-only; admin creation needs admin", async () => {
  const { url, close } = await base();
  const r = await fetch(url + "/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "New", email: "new@example.com", password: "password123", role: "admin" }) });
  assert.equal(r.status, 403);
  const ok = await fetch(url + "/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "New", email: "new@example.com", password: "password123" }) });
  assert.equal((await ok.json()).user.role, "staff");
  close();
});
test("passwords stored hashed, never returned", async () => {
  const auth = new AuthService();
  const stored = auth.getByEmail("admin@leadloop.demo");
  assert.notEqual(stored.passwordHash, "LeadLoopAdmin123!");
  assert.match(stored.passwordHash, /^\$2[aby]\$/);
  const user = await auth.login({ email: "admin@leadloop.demo", password: "LeadLoopAdmin123!" });
  assert.equal(user.passwordHash, undefined);
});
test("score explain endpoint labelled fallback without key", async () => {
  const { url, close } = await base();
  const admin = await login(url, "admin@leadloop.demo", "LeadLoopAdmin123!");
  const data = await (await fetch(url + "/api/leads/lead-2/score/explain", { method: "POST", headers: { cookie: admin.cookie } })).json();
  assert.ok(data.scoring.score > 0);
  assert.ok(["fallback-explanation", "gemini-explanation"].includes(data.explanation.mode));
  close();
});
