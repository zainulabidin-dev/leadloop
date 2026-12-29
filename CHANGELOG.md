# Changelog

## Premium redesign verify & ship — 2026-12-29

- Audited the earlier redesign attempt: already pushed (367bb0a) and live at
  https://leadloop-two.vercel.app with byte-identical assets; no duplicate
  redesign created. This pass gentled lead-card tilt (9°/8° → 5°/4.5°), fixed
  contrast (faint text #8a929e→#5f6873, ~3.1:1→5.6:1; primary button now ink
  on signal lime instead of white-on-lime ~1.8:1), added the live URL to the
  README, fixed entrance-animation fill (both → backwards) that was silently
  overriding tilt transforms on animated KPI cards, re-ran tests/build,
  pushed, redeployed and live-verified
  (desktop/mobile/reduced-motion, demo sign-in, explainable score breakdown).

## Premium UI redesign — 2026-12-29

- Charcoal + signal-lime pipeline-observatory identity: blueprint grid, loop-ring motif, mono numerals, stage-coloured board columns, pointer parallax, CSS 3D tilt on KPI/lead cards, shine micro-interactions, staggered entrances, 320px-safe responsive layout, reduced-motion support. No function, auth or explainable-scoring behaviour changed.

## QA responsive fix — 2026-12-29

- Fixed 397px minimum layout width on small screens: top bar wraps, KPI grid uses `minmax(0,1fr)`, toolbar input shrinks, form rows stack under 560px. Verified by live CSS injection at 320px; pushed (ecd89d0) and deployed the same day.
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
