# Architecture
- Client (React/Vite) talks to `/api` same-origin in production; locally Vite (5173) proxies `/api` to Express (4000).
- Express app (`server/src/app.js`) shared by local server and Vercel serverless entry (`api/index.js`).
- Business rules in services: `LeadService` (validation, stages, stats), `scoringService` (transparent 7-factor score), `AuthService` (bcrypt users, roles), `aiExplainService` (optional Gemini explanation, labelled fallback).
- Auth: JWT in httpOnly SameSite=Lax cookie (Secure in production); all lead routes require sign-in; delete is admin-only; login rate-limited; public registration is staff-only.
- Storage pluggable: `MemoryStore` (seeded fictional sample leads, demo default) or `MongoStore` (Mongoose `Lead` model with validation + indexes) when `MONGODB_URI` is set. Mongo path integration-tested against a real local mongod.
- Security headers + write rate limiting middleware; update patches are field-whitelisted.
