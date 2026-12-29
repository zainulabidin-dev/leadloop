# LeadLoop — CRM Lead Pipeline with Explainable Lead Scoring

A CRM lead pipeline for small teams: track enquiries from first contact to won deal, with stages, follow-up dates, notes, search, source filters, pipeline value, CSV export — and a lead score that always shows its reasons.

**Live demo:** https://leadloop-two.vercel.app (fictional sample leads, labelled in the UI; demo sign-in below)

> Demo note: fictional sample leads, labelled in the UI. Without `MONGODB_URI` data is in-memory and may reset on restart/cold start. Demo accounts: `admin@leadloop.demo` / `LeadLoopAdmin123!` and `staff@leadloop.demo` / `LeadLoopStaff123!` (disable with `SEED_DEMO_ACCOUNTS=false`).

## Explainable scoring (honest AI note)
The score is a transparent, deterministic rule engine (`server/src/services/scoringService.js`): seven named factors — pipeline stage (25), deal value (20), lead source (15), follow-up urgency (15), contact completeness (10), engagement notes (10), ownership (5) — each with points and a written reason, plus a suggested next action. It is **not** a black-box model. When `GEMINI_API_KEY` is set on the server, Gemini may rephrase the breakdown in plain language ("Explain this score"); without a key the UI shows a clearly labelled fallback summary. The score never depends on the model.

## Features
- Secure sign-in: bcrypt password hashing, httpOnly JWT session cookie, admin/staff roles (delete is admin-only), login rate limiting, public registration creates staff accounts only
- Six-stage pipeline board: New, Contacted, Qualified, Proposal, Won, Lost
- Lead score badge per card (Hot/Warm/Cool/Cold), sort by score, full factor breakdown + next action in lead details
- Add leads (validated), move stages, reschedule follow-ups, add notes, remove leads (admin)
- Search + source filter, overdue follow-up highlighting
- KPI header: open leads, pipeline/won value, follow-ups due, hot leads, average score
- CSV export including score and grade
- Security headers, write rate limiting, loading/error/empty/success states, responsive layout, reduced-motion support

## Stack
React + Vite · Node.js + Express · MongoDB via Mongoose (in-memory demo store by default) · bcryptjs + JWT cookies · plain JavaScript

## Run locally
```bash
npm run install:all
npm run dev:server   # API on http://localhost:4000
npm run dev:client   # UI on http://localhost:5173 (proxies /api)
npm test             # 36 server tests incl. real MongoDB integration (local mongod)
npm run build        # production client build
```
Copy `server/.env.example` to `server/.env`. Set `MONGODB_URI` for persistence, `JWT_SECRET` in production, `GEMINI_API_KEY` for Gemini score explanations.

## API (all lead routes require sign-in)
`POST /api/auth/register|login|logout`, `GET /api/auth/me`, `GET/POST /api/leads`, `PATCH/DELETE /api/leads/:id` (delete admin-only), `POST /api/leads/:id/notes`, `GET /api/leads/:id/score`, `POST /api/leads/:id/score/explain`, `GET /api/stats`, `GET /api/health`, `GET /api/meta`

## Structure
```
api/            Vercel serverless entry (same Express app)
client/         React + Vite UI
server/src/     config, app, middleware (security+auth), services (leads, scoring, auth, AI explain), store (memory + Mongo), models
server/tests/   service, API, auth, scoring and MongoDB integration tests
docs/           architecture, deployment, screenshots
```

## Limitations (honest)
- Users are in-memory in the demo (reset on restart); production moves users into MongoDB.
- Sample data resets without `MONGODB_URI`; MongoDB path is integration-tested locally against a real mongod, not against a hosted Atlas cluster.
- Gemini explanation needs `GEMINI_API_KEY`; fallback is labelled.
- No email sending, calendar sync or multi-team isolation yet (planned).

MIT licensed. Built by Zain Ul Abidin, Zain.Studio.
