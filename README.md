# KrishiHaat Server

KrishiHaat is a farm-to-home harvest pre-order marketplace for Bangladesh. This Express API provides authentication, crop and batch management, buyer orders, SSLCommerz payments, analytics, and a Gemini-powered assistant grounded in live marketplace data.

## Live service

- Client: `https://<your-client-domain>`
- Server API: `https://<your-server-domain>`
- Health check: `https://<your-server-domain>/api/health`
- GitHub repositories: add the client and server repository URLs before submission.

## Demo accounts

Run `npm run seed` after configuring MongoDB and BetterAuth. These dedicated demo accounts use **`HarvestDemo2026!`**.

| Role | Email |
| --- | --- |
| Admin | `admin@krishihaat.demo` |
| Verified operator | `barind@krishihaat.demo` |
| Verified operator | `sundarbans@krishihaat.demo` |
| Buyer | `buyer.one@krishihaat.demo` |
| Buyer | `buyer.two@krishihaat.demo` |
| Unverified operator (verification-flow demo) | `pending.operator@krishihaat.demo` |

The idempotent seed creates eight crops, 15 batches, and five paid demo orders with corresponding `VALID` payment records.

## Features and assignment challenges

- Modular Express/TypeScript API backed by MongoDB and Mongoose, with BetterAuth sessions and JWT role middleware.
- Operators manage their own harvests; only verified operators can publish batches. Admins manage crops and operator verification.
- Buyers can pre-order produce and review order/payment history. Admin and operator dashboards are supported with aggregation-based statistics.
- Server-side Gemini Harvest Assistant uses current crops and available batches to ground recommendations in marketplace data. Gemini credentials stay on the server.
- SSLCommerz callbacks validate transactions with the gateway before updating orders or inventory.

### Challenge 1 — Server-side search, filtering, and sorting

The batches endpoint applies search, category/district filters, and sorting in MongoDB.

### Challenge 2 — Token and role authorization

Protected endpoints validate the bearer JWT and verify the user's current role from the database. Public registration is restricted to buyer and operator roles.

### Challenge 3 — Server-side pagination

Batch results use nine items per page and return page metadata. The client keeps the selected page and filters in the URL.

### Challenge 4 — Atomic inventory decrement

Successful payment handling uses a conditional `Batch.findOneAndUpdate` decrement. If the requested quantity is no longer available, the order is cancelled with `refund_pending` while its validated `VALID` payment record is retained.

## Main server packages

- Express 4, TypeScript, Node.js
- Mongoose 8, MongoDB
- BetterAuth and JSON Web Token
- Google GenAI SDK (`@google/genai`) for the server-side assistant
- Zod, CORS, dotenv
- Development/build tools: `tsx`, TypeScript, and Node/Express/CORS/JWT type packages

## Local setup

Requirements: Node.js 20+ and a MongoDB database.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and configure `MONGODB_URI`, `BETTER_AUTH_SECRET`, `JWT_SECRET`, `SERVER_URL`, `CLIENT_URL`, and `BETTER_AUTH_URL`. Generate both auth secrets with cryptographically secure randomness and at least 32 characters. The Gemini assistant requires `GEMINI_API_KEY`; SSLCommerz checkout requires sandbox store credentials. Do not put server credentials in the client environment.

3. Seed demo users and marketplace data (the script is safe to rerun):

   ```bash
   npm run seed
   ```

4. Start the API:

   ```bash
   npm run dev
   ```

5. Check `http://localhost:5000/api/health`.

Useful checks and production build:

```bash
npm run typecheck
npm run build
npm start
```

Set SSLCommerz `success_url`, `fail_url`, and `cancel_url` through `SERVER_URL`. Configure `CLIENT_URL` to the deployed client origin for CORS and BetterAuth trusted origins.

See [the client README](../client/README.md) for frontend setup and demo login details.
