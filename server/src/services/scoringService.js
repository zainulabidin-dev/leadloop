// Explainable lead scoring.
//
// This is a transparent, deterministic scoring engine — NOT a black-box
// model and NOT a language model pretending to score. Every point comes
// from a named factor with a written reason, so a salesperson can see
// exactly why a lead ranks where it does and challenge any factor.
// An optional Gemini explanation (see aiExplainService.js) may rephrase
// this breakdown in plain language when GEMINI_API_KEY is configured;
// the score itself never depends on it.

const STAGE_POINTS = { New: 5, Contacted: 10, Qualified: 17, Proposal: 22, Won: 25, Lost: 0 };
const SOURCE_POINTS = { Referral: 15, LinkedIn: 12, Website: 10, Phone: 9, Email: 7, Other: 5 };

function valuePoints(value) {
  const v = Number(value || 0);
  if (v >= 8000) return [20, "Deal value $8,000 or more"];
  if (v >= 5000) return [16, "Deal value $5,000–$7,999"];
  if (v >= 3000) return [12, "Deal value $3,000–$4,999"];
  if (v >= 1500) return [8, "Deal value $1,500–$2,999"];
  if (v > 0) return [4, "Deal value under $1,500"];
  return [0, "No deal value recorded yet"];
}

function followUpPoints(lead, today) {
  if (["Won", "Lost"].includes(lead.stage)) return [0, "Closed lead — no follow-up needed"];
  if (!lead.nextFollowUp) return [0, "No follow-up date set"];
  const days = Math.round((new Date(lead.nextFollowUp) - new Date(today)) / 86400000);
  if (days < 0) return [15, `Follow-up overdue by ${-days} day${days === -1 ? "" : "s"} — act now`];
  if (days === 0) return [15, "Follow-up due today"];
  if (days <= 2) return [12, `Follow-up due in ${days} day${days === 1 ? "" : "s"}`];
  if (days <= 7) return [8, `Follow-up due in ${days} days`];
  return [4, `Follow-up scheduled in ${days} days`];
}

export function scoreLead(lead, { today = new Date().toISOString().slice(0, 10) } = {}) {
  const [valuePts, valueReason] = valuePoints(lead.value);
  const [followPts, followReason] = followUpPoints(lead, today);
  const notes = Array.isArray(lead.notes) ? lead.notes.length : 0;
  const factors = [
    { factor: "Pipeline stage", points: STAGE_POINTS[lead.stage] ?? 0, max: 25, reason: `Stage is ${lead.stage}` },
    { factor: "Deal value", points: valuePts, max: 20, reason: valueReason },
    { factor: "Lead source", points: SOURCE_POINTS[lead.source] ?? 5, max: 15, reason: `Came via ${lead.source || "Other"}` },
    { factor: "Follow-up urgency", points: followPts, max: 15, reason: followReason },
    {
      factor: "Contact completeness",
      points: (lead.email ? 5 : 0) + (lead.phone ? 3 : 0) + (lead.company ? 2 : 0),
      max: 10,
      reason: [lead.email && "email", lead.phone && "phone", lead.company && "company"].filter(Boolean).join(", ") || "no contact details",
    },
    {
      factor: "Engagement notes",
      points: notes >= 3 ? 10 : notes === 2 ? 7 : notes === 1 ? 4 : 0,
      max: 10,
      reason: notes ? `${notes} note${notes === 1 ? "" : "s"} recorded` : "No notes recorded yet",
    },
    {
      factor: "Ownership",
      points: lead.owner && lead.owner !== "Unassigned" ? 5 : 0,
      max: 5,
      reason: lead.owner && lead.owner !== "Unassigned" ? `Owned by ${lead.owner}` : "Unassigned — nobody is working it",
    },
  ];
  const score = factors.reduce((sum, f) => sum + f.points, 0);
  const grade = lead.stage === "Won" ? "Won" : lead.stage === "Lost" ? "Lost"
    : score >= 75 ? "Hot" : score >= 55 ? "Warm" : score >= 35 ? "Cool" : "Cold";
  const top = [...factors].sort((a, b) => b.points / b.max - a.points / a.max).slice(0, 2);
  const nextAction = lead.stage === "Won" ? "Ask for a review or referral."
    : lead.stage === "Lost" ? "Log the loss reason; revisit next quarter."
    : followPts === 15 ? "Follow up today — this lead is due."
    : lead.stage === "New" ? "Make first contact within one business day."
    : lead.stage === "Proposal" ? "Check the proposal was received and answer questions."
    : lead.owner === "Unassigned" || !lead.owner ? "Assign an owner so follow-up actually happens."
    : "Keep the scheduled follow-up and add a note after each touch.";
  return {
    score, grade, factors, nextAction,
    method: "explainable-scoring",
    summary: `${grade} lead (${score}/100). Strongest signals: ${top.map((f) => `${f.factor.toLowerCase()} (${f.points}/${f.max})`).join(" and ")}.`,
  };
}
