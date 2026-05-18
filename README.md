# Synergy Platform

Smart Manufacturing & Customer Automation Platform for stainless steel manufacturing and trading.

## Features

- **Customer communication** — Web AI chat plus WhatsApp/Telegram webhook stubs
- **Quotation & orders** — Stock-aware quotes, accept-to-order flow, status tracking
- **Inventory** — Real-time stock, reservations, low-stock visibility
- **3D designer** — Concept preview from text + **build123d CAD** (STEP/STL via OpenCascade)
- **Manufacturing** — Production task board with progress tracking

## Quick start

```bash
npm install
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts

| Role     | Email               | Password    |
|----------|---------------------|-------------|
| Admin    | admin@synergy.com   | synergy123  |
| Staff    | staff@synergy.com   | synergy123  |
| Customer | customer@demo.com   | synergy123  |

## Deploy on Vercel

The customer portal **requires PostgreSQL** — SQLite (`file:./dev.db`) cannot run on Vercel serverless.

1. In Vercel → your project → **Storage** → create **Postgres** (or use [Neon](https://neon.tech) and paste the URL).
2. Set environment variables:
   - `DATABASE_URL` — Postgres connection string (from Vercel Postgres or Neon)
   - `JWT_SECRET` — long random string (e.g. `openssl rand -base64 32`)
   - `OPENAI_API_KEY` — optional
3. **Redeploy** (build runs `prisma db push` to create tables).
4. Seed demo data once from your machine:
   ```bash
   DATABASE_URL="your-production-postgres-url" npx prisma db seed
   ```

If the database is missing, `/portal` redirects to `/setup` with instructions instead of HTTP 500.

CAD (build123d) does not run on Vercel; use the **Concept 3D** tab in production or host a separate CAD worker.

## Environment

Copy `.env.example` to `.env`. Key variables:

- `DATABASE_URL` — PostgreSQL URL (Neon, Vercel Postgres, or local Docker)
- `JWT_SECRET` — Session signing secret
- `OPENAI_API_KEY` — Optional; enables smarter AI replies and LLM-generated build123d scripts
- `CAD_PYTHON` — Optional; path to Python with build123d (default `python`)
- `WHATSAPP_*` / `TELEGRAM_BOT_TOKEN` — Optional messaging integrations

## Tech stack

- Next.js 15 (App Router), React 19, TypeScript
- Prisma + SQLite
- Tailwind CSS 4
- Three.js / React Three Fiber

## CAD pipeline (build123d / OpenCascade)

Manufacturing-grade geometry uses a local Python runner (not Vercel-compatible without a separate CAD worker):

```
User description → LLM (build123d Python) → cad-runner/execute.py → model.step + model.stl
```

1. Install **Python 3.10–3.13** (build123d does not support 3.14 yet) and dependencies:

```bash
# Windows example if you have the py launcher:
py -3.12 -m pip install -r cad-runner/requirements.txt
# Then point Synergy at that interpreter:
# CAD_PYTHON=py -3.12
```

Set `CAD_PYTHON` in `.env` to your 3.10–3.13 executable (e.g. `C:\Python312\python.exe`).

2. In the portal **3D Designer**, open the **CAD (STEP / STL)** tab and click **Generate STEP / STL**.

3. Outputs are served from `public/cad-output/{jobId}/out/`. STEP is suitable for CAM/CNC; STL for preview and 3D printing.

**Note:** [build123d](https://build123d.readthedocs.io/) and [CadQuery](https://cadquery.readthedocs.io/) both use the OpenCascade (OCP) kernel. This project uses **build123d** for script generation and execution.

## Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Development server       |
| `npm run build`| Production build         |
| `npm run db:setup` | Migrate + seed database |
