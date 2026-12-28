# Linklytics

Linklytics is a full-stack URL shortener and click analytics platform built with React, TypeScript, Express, and MongoDB Atlas. It provides authenticated link management, custom aliases, expiration controls, downloadable PNG QR codes, and real-time click-event analytics.

## Features

- **Authentication & Authorization**: User registration, login, logout, profile updates, and password changes using bcrypt password hashing (cost factor 12) and signed HS256 JWT Bearer tokens. Every link and analytics route enforces `ownerId` isolation.
- **URL Shortening & Management**:
  - Generate unique 7-character cryptographic short codes or choose custom aliases (3–40 chars, reserved-route guarded).
  - Strict `http://` / `https://` validation and self-redirect loop prevention.
  - Edit, pause/activate, delete, and schedule optional expiration dates.
  - Search by original URL, short code, or label; filter by `Active`, `Inactive`, or `Expired`; sort by creation date or click count; server-side pagination.
  - Branded error page for expired, paused, invalid, or missing short links.
- **Click Analytics**:
  - Atomic `clickCount` increment and `ClickEvent` persistence on every redirect.
  - Dashboard KPI cards (Total Links, Total Clicks, Active Links, Expired Links).
  - Interactive Recharts visualizations: daily and monthly clicks over time, device donut chart, browser and referrer breakdowns, and country breakdown (recorded only when trusted proxy geo headers are present).
  - Individual link analytics page with recent click log and CSV export.
- **QR Codes**: High-resolution 512×512 PNG QR code preview and download for every shortened URL via both client rendering and `GET /api/urls/:id/qr?download=1`.
- **Background Maintenance**: Hourly `node-cron` task that marks expired links inactive while preserving historical click events and analytics.
- **Theme & Responsive Design**: Light and dark themes with responsive desktop, tablet, and mobile layouts.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React, `qrcode`
- **Backend**: Node.js, Express 4, TypeScript, Mongoose, Zod, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `node-cron`
- **Database**: MongoDB Atlas

## Architecture Overview

```text
├── server.ts                  # Express bootstrap, MongoDB connection, cron scheduler, graceful shutdown
├── server/
│   ├── app.ts                 # Security headers, CORS, REST routes, redirect handler, Vite/static serving
│   ├── config/                # env.ts and db.ts (Mongoose connection & health status)
│   ├── jobs/                  # cron.ts (hourly expiry audit)
│   ├── middleware/            # auth.ts (JWT), dbGuard.ts, errorHandler.ts, rateLimit.ts
│   ├── models/                # User.ts, Url.ts, ClickEvent.ts
│   ├── routes/                # auth.ts, urls.ts, analytics.ts, redirect.ts
│   └── utils/                 # url.ts (validation/short codes), userAgent.ts (UA/referrer/geo)
└── src/
    ├── components/            # Layout, PublicHeader, Charts, CreateEditLinkModal, QrCodeModal, ConfirmDialog
    ├── context/               # AuthContext, ThemeContext, ToastContext, RouterContext
    ├── pages/                 # Landing, Login, Register, Dashboard, MyLinks, LinkDetail, Analytics, Settings, LinkError, NotFound
    ├── services/api.ts        # Typed API client holding JWT strictly in memory
    ├── types/                 # Shared TypeScript interfaces
    └── utils/                 # Date/number formatting, URL safety check, CSV export
```

A single Node.js + Express server handles:
1. Authenticated `/api/*` REST endpoints.
2. Public short-URL redirects (`/:code` and `/r/:code`).
3. Vite dev middleware in development or built static assets (`dist/`) in production.

## Database Structure (MongoDB / Mongoose)

### `User`
| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, 2–80 chars |
| `email` | String | Required, unique, lowercase, indexed |
| `passwordHash` | String | bcrypt hash (`select: false`) |
| `createdAt` / `updatedAt` | Date | Managed by Mongoose timestamps |

### `Url`
| Field | Type | Notes |
| --- | --- | --- |
| `ownerId` | ObjectId (`User`) | Required, indexed |
| `originalUrl` | String | Required, validated `http:` / `https:` (max 2048 chars) |
| `shortCode` | String | Required, unique, indexed |
| `customAlias` | String \| null | Optional custom slug |
| `title` | String | Optional human-readable label |
| `clickCount` | Number | Default `0`, incremented atomically on redirect |
| `isActive` | Boolean | Default `true`, indexed |
| `expiresAt` | Date \| null | Optional expiration timestamp, indexed |
| `createdAt` / `updatedAt` | Date | Managed by Mongoose timestamps |

Compound indexes: `{ ownerId: 1, createdAt: -1 }`, `{ ownerId: 1, clickCount: -1 }`, `{ ownerId: 1, isActive: 1, expiresAt: 1 }`.

### `ClickEvent`
| Field | Type | Notes |
| --- | --- | --- |
| `urlId` | ObjectId (`Url`) | Required, indexed |
| `ownerId` | ObjectId (`User`) | Required, indexed |
| `clickedAt` | Date | Default `Date.now`, indexed |
| `referrer` | String | Parsed hostname or `Direct` |
| `deviceType` | String | `Desktop`, `Mobile`, `Tablet`, `Bot`, or `Unknown` |
| `browser` | String | Detected from User-Agent |
| `os` | String | Detected from User-Agent |
| `country` | String \| null | Extracted from trusted proxy headers (`cf-ipcountry`, `x-vercel-ip-country`, etc.) only when present |

Compound indexes: `{ urlId: 1, clickedAt: -1 }`, `{ ownerId: 1, clickedAt: -1 }`.

## Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env`):

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes (prod) | Strong random secret used to sign HS256 JWTs (`openssl rand -hex 32`) |
| `JWT_EXPIRES_IN` | No | Token lifetime (default: `7d`) |
| `PORT` | No | Server port (default: `3000`; Render sets this automatically) |
| `APP_URL` | Yes (prod) | Public base URL used to build short URLs and QR targets (e.g., `https://linklytics.onrender.com`) |
| `CORS_ORIGIN` | Recommended | Comma-separated allowed origins (e.g., `https://linklytics.onrender.com`) |

## Local Installation

```bash
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and JWT_SECRET
npm run dev
```

Visit `http://localhost:3000`.

### Build & Type Check

```bash
npm run lint
npm run build
npm run start:prod
```

## API Endpoint Reference

### Health & Public
- `GET /api/health` — Server and MongoDB connection readiness.
- `GET /api/public/resolve/:code` — Public status check (`active`, `inactive`, `expired`, `not_found`).
- `GET /:code` and `GET /r/:code` — Logs click event, increments `clickCount`, redirects (`302`) to destination or `/link-error`.

### Authentication
- `POST /api/auth/register` — Create user account and return JWT.
- `POST /api/auth/login` — Authenticate and return JWT.
- `POST /api/auth/logout` — Logout acknowledgement.
- `GET /api/auth/me` — Get current user profile *(Auth required)*.
- `PATCH /api/auth/profile` — Update user display name *(Auth required)*.
- `PATCH /api/auth/password` — Change password *(Auth required)*.

### URL Management *(Auth required)*
- `GET /api/urls?search=&status=all|active|inactive|expired&sort=newest|oldest|clicks_desc|clicks_asc&page=1&limit=10`
- `POST /api/urls` — Shorten a URL with optional `title`, `customAlias`, and `expiresAt`.
- `GET /api/urls/:id` — Fetch a single owned link.
- `PATCH /api/urls/:id` — Edit destination, label, alias, active status, or expiration date.
- `DELETE /api/urls/:id` — Delete link and associated `ClickEvent` documents.
- `GET /api/urls/:id/qr?download=1` — Stream 512px PNG QR code.
- `GET /api/urls/:id/analytics?range=7d|30d|90d|1y` — Per-link time-series and breakdown analytics.

### Dashboard Analytics *(Auth required)*
- `GET /api/analytics/overview?range=7d|30d|90d|1y` — Aggregated overview metrics, popular links, recent activity, time-series clicks, devices, browsers, referrers, and countries.

## MongoDB Atlas Setup

1. Create a free M0 cluster in [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user with **Read and write to any database** permissions.
3. Under **Network Access**, add the IP addresses allowed to connect (for Render free tier, allow `0.0.0.0/0` or configure Render's outbound IP ranges).
4. Click **Connect → Drivers** and copy the `mongodb+srv://...` connection string.
5. Append `/linklytics` before the `?` query string and set it as `MONGODB_URI`.

## Deployment on Render

This repository includes a `render.yaml` blueprint:

1. Push your repository to GitHub (confirm `.env` is ignored by `.gitignore`).
2. In Render, choose **New → Blueprint** (or **New → Web Service**).
3. Configure:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start:prod`
   - **Health Check Path**: `/api/health`
4. Add environment variables in Render Dashboard:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your MongoDB Atlas URI>`
   - `JWT_SECRET=<strong random hex string>`
   - `JWT_EXPIRES_IN=7d`
   - `APP_URL=https://<your-service>.onrender.com`
   - `CORS_ORIGIN=https://<your-service>.onrender.com`
5. Deploy and verify `GET /api/health` returns `"database": { "configured": true, "connected": true }`.

## Screenshots

Add screenshots of your deployed instance here after setup:
- Landing Page (`docs/landing.png`)
- Dashboard Overview (`docs/dashboard.png`)
- My Links Table (`docs/links.png`)
- Link Analytics & QR Code (`docs/analytics.png`)

## Security Notes

- Database credentials and `JWT_SECRET` exist exclusively on the server and are never exposed to the client bundle.
- Client holds the JWT strictly in JS memory rather than `localStorage` or `sessionStorage`.
- All user inputs are validated with Zod, regex search inputs are escaped, URL destinations are restricted to `http:` / `https:`, and `cors` restricts cross-origin requests to configured origins.
- Rate limits protect authentication, API usage, link creation, and redirect routes.
