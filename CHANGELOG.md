# Changelog

## Premium UI redesign — 2026-12-29

- Charcoal + signal-lime pipeline-observatory identity: blueprint grid, loop-ring motif, mono numerals, stage-coloured board columns, pointer parallax, CSS 3D tilt on KPI/lead cards, shine micro-interactions, staggered entrances, 320px-safe responsive layout, reduced-motion support. No function, auth or explainable-scoring behaviour changed.

## QA responsive fix — 2026-12-29

- Fixed 397px minimum layout width on small screens: top bar wraps, KPI grid uses `minmax(0,1fr)`, toolbar input shrinks, form rows stack under 560px. Verified by live CSS injection at 320px; local fix pending push/deploy.
## 1.1.0 — 2026-12-29
- Explainable lead scoring: 7-factor transparent engine with per-factor reasons, grades, next action, sort by score, score in CSV, hot-lead/average-score KPIs.
- Optional Gemini score explanation with clearly labelled fallback (score never depends on the model).
- Authentication + RBAC: bcrypt hashing, httpOnly JWT cookie, admin/staff roles, admin-only delete, login rate limiting, demo accounts.
- MongoDB model validation/indexes + real mongod integration test (CRUD, validation, unique index, preservation).
- Fresh screenshots + real recorded demo video with captions.
## 1.0.0 — 2026-12-29
- Initial release: six-stage lead pipeline, lead CRUD, notes, follow-ups, search/filter, KPI stats, CSV export, tests, Vercel deployment.

## 2026-12-29 (Infra)
- Added MIT `LICENSE` and GitHub Actions CI (`.github/workflows/ci.yml`: install, test, check/build as applicable). Not pushed/deployed in this change.
