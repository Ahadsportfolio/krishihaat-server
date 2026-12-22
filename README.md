# KrishiHaat Server

The KrishiHaat server is an Express and TypeScript API for a farm-to-home harvest pre-order platform. It provides authentication, crops, batches, orders, SSLCommerz payments, role dashboards, analytics, and a Gemini-powered Harvest Assistant.

## Live Deployment

| Resource | URL |
| --- | --- |
| Client | https://ahadsportfolio-krishihaat-client.vercel.app |
| Server API | https://krishihaat-server-iota.vercel.app |
| Health check | https://krishihaat-server-iota.vercel.app/api/health |
| Server repository | https://github.com/Ahadsportfolio/krishihaat-server |
| Client repository | https://github.com/Ahadsportfolio/krishihaat-client |

## Demo Accounts

All accounts use the dedicated password `HarvestDemo2026!`.

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@krishihaat.demo` | `HarvestDemo2026!` |
| Verified operator | `barind@krishihaat.demo` | `HarvestDemo2026!` |
| Verified operator | `sundarbans@krishihaat.demo` | `HarvestDemo2026!` |
| User / buyer | `buyer.one@krishihaat.demo` | `HarvestDemo2026!` |
| User / buyer | `buyer.two@krishihaat.demo` | `HarvestDemo2026!` |
| Unverified operator | `pending.operator@krishihaat.demo` | `HarvestDemo2026!` |

Run `npm run seed` to create or safely refresh the demo accounts and marketplace data.

## Features

- MongoDB/Mongoose data for crops, batches, orders, payments, and users
- BetterAuth sessions and signed JWT role authorization
- Public batch discovery with MongoDB search, filters, sorting, and pagination
- Verified-operator batch creation and batch lifecycle management
- Buyer order and payment history
- Admin crop, user, batch, payment, and analytics management
- MongoDB aggregation statistics and Recharts-ready chart data
- Server-side Gemini assistant grounded in live crops and batches
- SSLCommerz initialization, validation, callbacks, and payment records
- Server-side order total calculation
- Atomic inventory reservation after successful payment validation

## Assignment Challenges

| Challenge | Implementation |
| --- | --- |
| 1 — Public search/filter/sort | Query parameters are applied through MongoDB in the public batch endpoint |
| 2 — Authentication and roles | BetterAuth session plus `verifyToken`, `verifyUser`, `verifyOperator`, and `verifyAdmin` |
| 3 — Pagination | Nine-item MongoDB pages with page metadata |
| 4 — Overselling prevention | Conditional `Batch.findOneAndUpdate` atomically decrements stock; failure sets cancellation and refund-pending status |

## Architecture

```text
src/
├── config/              # Environment, database, and BetterAuth
├── middlewares/         # JWT and role authorization
├── modules/
│   ├── admin/
│   ├── ai/
│   ├── batch/
│   ├── crop/
│   ├── operator/
│   ├── order/
│   ├── payment/
│   └── user/
├── seed/                # Idempotent demo data
├── types/               # Express declarations
└── utils/               # Shared helpers
```

Each feature module separates routes, controllers, services, and Mongoose models where applicable.

## Tech Stack

- Node.js and Express
- TypeScript
- MongoDB and Mongoose
- BetterAuth
- JSON Web Token
- Zod
- CORS and dotenv
- Google Gemini via `@google/genai`
- SSLCommerz sandbox integration

## Main API Groups

- `GET /api/health`
- `/api/auth/*` — BetterAuth
- `/api/users/*` — authenticated profile
- `/api/crops/*` — public listing and admin management
- `/api/batches/*` — public discovery and operator management
- `/api/orders/*` — buyer pre-orders
- `/api/payments/*` — buyer payment history
- `/api/operator/*` — operator analytics
- `/api/admin/*` — admin analytics and management
- `/api/ai/*` — server-grounded Gemini assistant
- `/api/payment/*` — SSLCommerz callbacks

All protected APIs require `Authorization: Bearer <jwt>` and the appropriate role middleware. Public registration cannot assign the `admin` role.

## Local Setup

**Requirements:** Node.js 20+, MongoDB, and optional SSLCommerz/Gemini sandbox credentials.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the server environment template:

   ```bash
   copy ..\templates\server.env.example .env
   ```

3. Configure the required variables:

   ```dotenv
   NODE_ENV=development
   PORT=5000
   SERVER_URL=http://localhost:5000
   CLIENT_URL=http://localhost:3000
   BETTER_AUTH_URL=http://localhost:5000
   MONGODB_URI=your_mongodb_connection_string
   BETTER_AUTH_SECRET=your_long_random_secret
   JWT_SECRET=your_separate_long_random_secret
   JWT_EXPIRES_IN=7d
   GEMINI_API_KEY=your_server_only_gemini_key
   SSLCOMMERZ_STORE_ID=your_sandbox_store_id
   SSLCOMMERZ_STORE_PASSWORD=your_sandbox_store_password
   SSLCOMMERZ_IS_LIVE=false
   ```

4. Seed the database:

   ```bash
   npm run seed
   ```

5. Start the API:

   ```bash
   npm run dev
   ```

6. Verify:

   ```text
   http://localhost:5000/api/health
   ```

Never place server secrets or `NEXT_PUBLIC_*` variables in the client repository.

## Validation

```bash
npm run typecheck
npm run build
npm start
```

## Production Configuration

- Set `CLIENT_URL` to the deployed client origin.
- Set `SERVER_URL` to the deployed server origin.
- Set `BETTER_AUTH_URL` to the deployed server origin.
- Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_AUTH_URL` in the client deployment.
- Configure both Vercel applications and redeploy after environment changes.
- Keep SSLCommerz callback URLs on `SERVER_URL`.
- Configure CORS and BetterAuth trusted origins for the client origin.

See the [client README](../client/README.md) for frontend setup and demo login details.
