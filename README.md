# GCSE & A-Level Resources — Digital Store

A full-stack ecommerce storefront for selling downloadable GCSE and A-Level
revision resources (notes, question packs, etc.). Built with Next.js 16 (App
Router), PostgreSQL/Prisma, NextAuth (credentials), and Stripe Checkout.

## Features

- **Catalogue** — browse/search resources, filter by subject, level (GCSE /
  A-Level), exam board, and tier.
- **Accounts** — email/password registration and login (NextAuth, JWT
  sessions).
- **Cart & checkout** — client-side cart, discount codes, Stripe Checkout for
  payment, webhook-driven order fulfillment.
- **Entitlements & downloads** — secure, per-user download links that only
  work for resources the signed-in user has actually paid for.
- **Reviews** — purchasers can leave a star rating + comment on resources
  they own.
- **Admin dashboard** (`/admin`, role-gated) — create/edit/publish products
  with file + cover image upload, view all orders, manage discount codes.
- **Pluggable storage & email** — local disk storage in dev, S3-compatible
  storage (AWS S3, Cloudflare R2, ...) in production; email receipts via
  Resend, or logged to the console if no API key is configured.

## Requirements

- Node.js 20.9+
- PostgreSQL 14+
- A Stripe account (test mode is fine) for real checkout — the app runs
  without one, but checkout will show a "payments not configured" message.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the env file and fill in values (see comments in the file):

   ```bash
   cp .env.example .env
   ```

   At minimum, set `DATABASE_URL` and `AUTH_SECRET` (generate one with
   `openssl rand -base64 32`). Stripe/Resend/S3 keys are optional — features
   that need them degrade gracefully without crashing the app.

3. Start Postgres. Either with the included `docker-compose.yml`:

   ```bash
   docker compose up -d
   ```

   or point `DATABASE_URL` at any Postgres instance you already have.

4. Run migrations and seed sample data (10 subjects, 40 products, a demo
   admin + student account, and a discount code):

   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

   Demo logins (password for both is `password123`):
   - `admin@example.com` — has access to `/admin`
   - `student@example.com` — already owns two seeded products, useful for
     testing downloads and reviews

5. Run the dev server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Payments (Stripe)

1. Set `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` from your
   Stripe dashboard (test mode keys are fine for development).
2. Forward webhooks to your local server and copy the printed signing secret
   into `STRIPE_WEBHOOK_SECRET`:

   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

3. Checkout creates a Stripe Checkout Session per order; the webhook (or a
   fallback check on the success page) marks the order `PAID` and unlocks
   downloads.

## File storage

Set `STORAGE_DRIVER=local` (default) to store uploaded files under
`./storage` on disk — fine for development, not for serverless/production
deployments with ephemeral filesystems. Set `STORAGE_DRIVER=s3` and fill in
the `S3_*` variables to use AWS S3 or any S3-compatible provider (e.g.
Cloudflare R2) instead.

Paid resource files are only ever streamed through the authenticated
`/api/download/[orderItemId]` route after an entitlement check — they are
never served by the public `/api/files` route, which only serves cover
images and preview excerpts.

## Project structure

```
prisma/               Prisma schema, migrations, seed script
src/app/              Next.js App Router pages & API routes
src/app/admin/        Role-gated admin dashboard (products, orders, discounts)
src/components/       Shared React components
src/lib/               Server-side helpers: db, auth, storage, email, stripe,
                       cart store, product queries, validation schemas
```

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — production build
- `npm run start` — run the production build
- `npx eslint .` — lint
- `npx tsc --noEmit` — type-check
- `npx prisma studio` — browse the database

## Known limitations / next steps

- Single currency per order (all seeded products use GBP).
- No password reset flow yet.
- Turbopack prints a benign "whole project traced" warning for the local
  storage route during `next build`; it does not affect the build output.
