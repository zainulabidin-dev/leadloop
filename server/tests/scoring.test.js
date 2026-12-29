import test from "node:test";
import assert from "node:assert/strict";
import { scoreLead } from "../src/services/scoringService.js";
import { explainScore } from "../src/services/aiExplainService.js";

const base = { name: "A", company: "B", email: "a@b.co", phone: "123", source: "Referral", stage: "Proposal", value: 9000, owner: "Zain", nextFollowUp: "2026-12-29", notes: [{ text: "x" }, { text: "y" }, { text: "z" }] };

test("strong lead scores Hot with full factor breakdown", () => {
  const s = scoreLead(base, { today: "2026-12-29" });
  assert.equal(s.score, 97); // Proposal stage is 22/25; 100 needs Won
  assert.equal(s.grade, "Hot");
  assert.equal(s.factors.length, 7);
  assert.equal(s.factors.reduce((a, f) => a + f.max, 0), 100);
  assert.ok(s.factors.every((f) => f.reason.length > 3));
  assert.equal(s.method, "explainable-scoring");
});
test("weak lead scores Cold and explains why", () => {
  const s = scoreLead({ stage: "New", source: "Other", value: 0, owner: "Unassigned", notes: [] }, { today: "2026-12-29" });
  assert.equal(s.grade, "Cold");
  assert.match(s.nextAction, /first contact/i);
});
test("overdue follow-up raises urgency points", () => {
  const s = scoreLead({ ...base, nextFollowUp: "2026-12-20" }, { today: "2026-12-29" });
  const f = s.factors.find((x) => x.factor === "Follow-up urgency");
  assert.equal(f.points, 15);
  assert.match(f.reason, /overdue by 9 days/);
});
test("won and lost grades are terminal", () => {
  assert.equal(scoreLead({ ...base, stage: "Won" }).grade, "Won");
  assert.equal(scoreLead({ ...base, stage: "Lost" }).grade, "Lost");
});
test("deterministic: same input, same score", () => {
  assert.deepEqual(scoreLead(base, { today: "2026-12-29" }), scoreLead(base, { today: "2026-12-29" }));
});
test("explanation without key is labelled fallback, never fake AI", async () => {
  const s = scoreLead(base, { today: "2026-12-29" });
  const e = await explainScore(base, s, { apiKey: "" });
  assert.equal(e.mode, "fallback-explanation");
  assert.match(e.text, /Demo fallback/);
});
test("gemini explanation used only when key + response present", async () => {
  const s = scoreLead(base, { today: "2026-12-29" });
  const fetchImpl = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: "Hot because proposal stage." }] } }] }) });
  const e = await explainScore(base, s, { apiKey: "test-key", fetchImpl });
  assert.equal(e.mode, "gemini-explanation");
});
test("gemini failure falls back honestly", async () => {
  const s = scoreLead(base, { today: "2026-12-29" });
  const e = await explainScore(base, s, { apiKey: "k", fetchImpl: async () => { throw new Error("down"); } });
  assert.equal(e.mode, "fallback-explanation");
});
