# Bechedaw.com — Client (Next.js)

Community buy & sell marketplace for pre-owned goods in Bangladesh.

Check it out here : https://bechedao-client.vercel.app/

## Stack
- Next.js 16 (App Router, JavaScript) + React 19
- Better Auth 1.7 (email/password + Google) with the MongoDB adapter — **auth lives only here**
- Better Auth JWT plugin (`jwt()` server / `jwtClient()` client); tokens are fetched from `GET /api/auth/token` and sent to Express as `Authorization: Bearer …` (centralized in `src/lib/api.js`)
- Tailwind CSS 4 + shadcn-style UI components, `react-hot-toast`-style toasts via the shadcn toast manager

## Run locally
```bash
npm install
cp .env.example .env   # fill real values (see below)
npm run dev            # http://localhost:3000
npm run build && npm start
npm run lint
```

## Environment variables (names only — see `.env.example`)
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SERVER_URL`, `MONGODB_URI`, `MONGODB_DB`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

Server-only secrets (`STRIPE_SECRET_KEY`, `IMGBB_API_KEY`, `GEMINI_API_KEY`) belong in `bechedao-server/.env`, never here.

## Pages
Home · Browse Listings (backend search/filter/sort/pagination) · Listing Details · Categories · About · Contact · Login · Register (Buy/Sell) · Become a Seller · Dashboard (buyer/seller/admin tabs at `/dashboard` and `/dashboard/<section>`) · 404 · Unauthorized

## Architecture notes
- The **only** Next.js server route is the Better Auth handler at `src/app/api/auth/[...all]/route.js`.
- All marketplace data comes from the Express API (`NEXT_PUBLIC_SERVER_URL`); Next.js route guards are UX-only, Express/JWKS is the security boundary.
- Bechedaw Assistant widget calls `POST /api/ai/chat` on Express (keys stay server-side).
