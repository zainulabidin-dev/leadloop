# Deployment
Vercel single project: static client build (`client/dist`) + Express API serverless function (`api/index.js`), wired in `vercel.json`.
Env: `MONGODB_URI` (persistence), `JWT_SECRET` (production sessions), `GEMINI_API_KEY` (optional Gemini explanations), `SEED_DEMO_ACCOUNTS=false` to disable demo logins, `CLIENT_ORIGIN`.
Without `MONGODB_URI`, sample data re-seeds on cold start and changes may reset. Without `JWT_SECRET`, sessions reset on cold start.
