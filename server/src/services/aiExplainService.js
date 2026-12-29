// Optional Gemini explanation of an explainable score.
//
// Honesty contract (same as HelpDesk AI): without GEMINI_API_KEY this
// returns a clearly labelled fallback built from the factor breakdown.
// It never presents template text as a live AI response. The score
// itself is always computed by scoringService.js, never by the model.
import { config } from "../config/env.js";

export async function explainScore(lead, scoring, { fetchImpl = fetch, apiKey = config.geminiApiKey } = {}) {
  if (!apiKey) {
    return {
      mode: "fallback-explanation",
      text: `${scoring.summary} ${scoring.nextAction} (Demo fallback: set GEMINI_API_KEY on the server for a Gemini-written explanation. The score above is computed by LeadLoop's transparent scoring rules either way.)`,
    };
  }
  const prompt = [
    "You explain a CRM lead score to a salesperson in 2-3 plain sentences.",
    "Use ONLY the factor breakdown below. Do not invent facts about the lead.",
    `Lead: ${lead.name} at ${lead.company}, stage ${lead.stage}, value $${lead.value}.`,
    `Score: ${scoring.score}/100 (${scoring.grade}).`,
    "Factors: " + scoring.factors.map((f) => `${f.factor} ${f.points}/${f.max} (${f.reason})`).join("; "),
    `Suggested next action: ${scoring.nextAction}`,
  ].join("\n");
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${config.geminiModel}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      }
    ).finally(() => clearTimeout(timer));
    if (!res.ok) throw new Error(`Gemini responded ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join("").trim();
    if (!text) throw new Error("Gemini returned no text");
    return { mode: "gemini-explanation", text };
  } catch {
    return {
      mode: "fallback-explanation",
      text: `${scoring.summary} ${scoring.nextAction} (Gemini explanation unavailable right now; showing the transparent factor summary instead.)`,
    };
  }
}
