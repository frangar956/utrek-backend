# UshuaiaTrek — Production Infrastructure Guide

## Architecture Overview

```
                    Namecheap DNS
                         |
        +----------------+----------------+
        |                                 |
   www.ushuaiatrek.com            api.ushuaiatrek.com
   (CNAME → Vercel)              (CNAME → Railway/Render)
        |                                 |
   +----+----+                    +-------+-------+
   |  Vercel |                    | Backend Host  |
   | Next.js |  --- /api/* --->   |  Express.js   |
   | Frontend|  (API rewrite)     |  + PostgreSQL |
   +---------+                    +---------------+
```

## 1. Domain Configuration (Namecheap)

### DNS Records

After registering `ushuaiatrek.com` on Namecheap, configure these DNS records:

| Type  | Host  | Value                          | TTL  |
|-------|-------|--------------------------------|------|
| A     | @     | 76.76.21.21                    | Auto |
| CNAME | www   | cname.vercel-dns.com           | Auto |
| CNAME | api   | (your backend host CNAME)      | Auto |

> The A record for `@` points to Vercel's IP for root domain redirects.
> The `www` CNAME points to Vercel where the frontend is deployed.
> The `api` CNAME points to your backend hosting platform.

### Namecheap Setup Steps

1. Log in to Namecheap → Domain List → `ushuaiatrek.com` → Manage
2. Go to "Advanced DNS" tab
3. Remove any default parking records
4. Add the DNS records listed above
5. Set nameservers to "Namecheap BasicDNS" (default)

### SSL Certificates

- **Frontend (Vercel):** SSL is automatically provisioned by Vercel when the domain is added
- **Backend (Railway/Render):** SSL is automatically provisioned by the hosting platform
- Both use Let's Encrypt certificates that auto-renew

## 2. Frontend Deployment (Vercel)

### Initial Setup

1. Push `utrek-website` repository to GitHub
2. Go to [vercel.com](https://vercel.com) → Import Project → Select the repository
3. Configure:
   - **Framework Preset:** Next.js
   - **Root Directory:** `./` (repository root)
   - **Build Command:** `pnpm exec next build --webpack`
   - **Install Command:** `pnpm install`

### Environment Variables (Vercel Dashboard)

Set these in Vercel → Project → Settings → Environment Variables:

| Variable | Production Value |
|----------|-----------------|
| `NEXT_PUBLIC_API_URL` | `https://api.ushuaiatrek.com` |
| `NEXT_PUBLIC_WHATSAPP_CONTACT_NUMBER` | `5492901XXXXXX` |
| `NEXT_PUBLIC_SITE_URL` | `https://www.ushuaiatrek.com` |

### Custom Domain

1. In Vercel → Project → Settings → Domains
2. Add `www.ushuaiatrek.com` (primary)
3. Add `ushuaiatrek.com` (redirect to www)
4. Vercel will verify DNS and provision SSL automatically

## 3. Backend Deployment

### Option A: Railway (Recommended)

Railway provides managed PostgreSQL and automatic deployments.

1. Sign up at [railway.app](https://railway.app)
2. Create a new project → "Deploy from GitHub repo"
3. Select `utrek-backend` repository
4. Add a PostgreSQL plugin to the project
5. Railway auto-detects the `Dockerfile`

**Environment variables (Railway dashboard):**

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `PORT` | `3001` |
| `FRONTEND_URL` | `https://www.ushuaiatrek.com,https://ushuaiatrek.com` |
| `DATABASE_URL` | (auto-populated by Railway PostgreSQL plugin) |
| `DATABASE_SSL` | `true` |
| `DATABASE_POOL_MAX` | `20` |
| `DATABASE_SEED` | `true` (first deploy only, then set to `false`) |
| `RATE_LIMIT_MAX` | `200` |

**Custom domain:**
1. Railway → Project → Settings → Custom Domain
2. Add `api.ushuaiatrek.com`
3. Copy the CNAME value → Add to Namecheap DNS

### Option B: Render

1. Sign up at [render.com](https://render.com)
2. New → Web Service → Connect repository
3. Configure:
   - **Runtime:** Docker
   - **Region:** South America (São Paulo)
4. Add a PostgreSQL database (Render dashboard)
5. Set environment variables (same as Railway table above)
6. Add custom domain `api.ushuaiatrek.com`

### Option C: DigitalOcean App Platform

1. Create App → GitHub repository
2. Add a managed PostgreSQL database ($7/mo)
3. Configure environment variables
4. Add custom domain

## 4. Database

### Schema

The initial schema is in `migrations/001_initial_schema.sql`. It creates:

- `activities` — Activity catalog with JSONB for dates/gallery
- `trekking_details` — Extended trekking info with JSONB for itinerary/lists
- `calendar_events` — Scheduled events
- `bookings` — Booking records (persisted)
- `contact_messages` — Contact form submissions (persisted)
- `_migrations` — Migration tracking table

### Running Migrations

Migrations run automatically on server startup when `DATABASE_URL` is set. Manual run:

```bash
DATABASE_URL=postgresql://... npx tsx src/db/migrate.ts
```

### Seeding

Set `DATABASE_SEED=true` on first deployment to populate catalog data. Disable after:

```bash
DATABASE_URL=postgresql://... DATABASE_SEED=true npx tsx src/index.ts
```

### Backups

**Automated backups** are handled by the hosting platform:
- **Railway:** Automatic daily backups (retained 7 days)
- **Render:** Automatic daily backups (retained 7 days)
- **DigitalOcean:** Automatic daily backups (retained 7 days)

**Manual backups** using the included script:

```bash
DATABASE_URL=postgresql://... ./scripts/backup-db.sh
```

Backups are stored in `./backups/` as gzipped SQL dumps. Retention: 30 days by default.

**Restore from backup:**

```bash
gunzip -c backups/utrek_backup_YYYYMMDD_HHMMSS.sql.gz | psql DATABASE_URL
```

## 5. CI/CD Pipeline

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs on every push and PR:

1. **Build & Type Check** — Compiles TypeScript
2. **Test Database Migrations** — Spins up PostgreSQL, runs migrations
3. **Deploy** — (on main branch merge) Triggers production deployment

### Enabling Deployment

Uncomment the appropriate deploy step in `.github/workflows/ci.yml` and add secrets:

**Railway:**
- Add `RAILWAY_TOKEN` to GitHub repo secrets

**Render:**
- Add `RENDER_DEPLOY_HOOK` to GitHub repo secrets (from Render dashboard)

**DigitalOcean:**
- Add `DIGITALOCEAN_ACCESS_TOKEN` to GitHub repo secrets

## 6. Monitoring & Logging

### Application Logging

- **Development:** `morgan("dev")` — concise colored output
- **Production:** `morgan("combined")` — Apache combined log format

Logs are output to stdout/stderr and captured by the hosting platform's log aggregation.

### Health Check

```
GET /api/health
```

Returns:
```json
{
  "status": "ok",
  "timestamp": "2026-05-05T12:00:00.000Z",
  "uptime": 3600,
  "environment": "production",
  "database": "connected"
}
```

### Platform Monitoring

- **Vercel:** Built-in Analytics (already configured via `@vercel/analytics`)
- **Railway/Render:** Built-in metrics (CPU, memory, request count)
- **Optional:** Add [Sentry](https://sentry.io) for error tracking:
  ```bash
  npm install @sentry/node
  ```

### Uptime Monitoring (Recommended)

Use a free uptime monitoring service to alert on downtime:
- [UptimeRobot](https://uptimerobot.com) — Monitor `https://api.ushuaiatrek.com/api/health`
- [Better Uptime](https://betteruptime.com) — Monitor both frontend and backend

## 7. Security

### Implemented

- **Helmet** — Sets security HTTP headers (X-Frame-Options, etc.)
- **Rate Limiting** — 100 req/15min general, 20 req/15min for write endpoints
- **CORS** — Restricted to configured frontend origins
- **Input Validation** — Zod schemas on all POST endpoints
- **Request Size Limit** — 10KB JSON body limit
- **Non-root Docker** — Container runs as unprivileged user
- **HSTS** — Strict-Transport-Security header on frontend
- **X-Frame-Options** — DENY (prevents clickjacking)

### Recommended Additional Steps

1. **Set up WAF** — If using Cloudflare, enable WAF rules for DDoS protection
2. **Enable 2FA** — On GitHub, Vercel, hosting platform, and Namecheap accounts
3. **Rotate secrets** — Change database passwords periodically
4. **Audit dependencies** — Run `npm audit` regularly
5. **Add authentication** — For admin endpoints (`GET /api/bookings`, `GET /api/contact`)

## 8. Local Development

### Quick Start

```bash
# Start PostgreSQL
docker compose up postgres -d

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

### Without Docker (in-memory mode)

```bash
npm install
# Don't set DATABASE_URL — server falls back to in-memory storage
npm run dev
```

## 9. Cost Estimates

| Service | Free Tier | Paid |
|---------|-----------|------|
| **Vercel** (Frontend) | 100GB bandwidth/mo | $20/mo (Pro) |
| **Railway** (Backend + DB) | $5 credit/mo | ~$10-15/mo |
| **Render** (Backend + DB) | Free tier available | ~$12/mo |
| **Namecheap** (Domain) | — | ~$10/year |
| **UptimeRobot** (Monitoring) | 50 monitors | Free |
| **Total (estimated)** | | **~$15-25/mo + $10/year** |
