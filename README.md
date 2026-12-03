# LivePDF — Full-Stack Next.js App

A live document platform where you create documents once and they always stay updated. Download a `.lpdf` file — it opens in any browser and fetches the latest content every time.

## Stack

- **Next.js 14** (App Router)
- **Supabase** (Auth + PostgreSQL)
- **TipTap** (Rich text editor)
- **next-pwa** (PWA + Workbox service worker)
- **Tailwind CSS**
- **Zustand** (Client state)

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Create Supabase project
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Run the SQL migrations in order:
   - `supabase/migrations/001_init.sql`
   - `supabase/migrations/002_helpers.sql`
3. Enable Google OAuth in Supabase Auth settings (optional)

### 3. Environment variables
```bash
cp .env.local.example .env.local
```
Fill in your Supabase URL and keys from your project settings.

### 4. Run
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
app/
├── page.tsx                  # Landing page
├── login/                    # Login page
├── signup/                   # Signup page
├── auth/callback/            # OAuth callback
├── dashboard/
│   ├── page.tsx              # Doc grid
│   ├── new/                  # Create new doc (server redirect)
│   ├── [id]/                 # Editor
│   │   └── settings/         # Doc settings + delete
│   └── analytics/            # Analytics page
├── d/[id]/                   # Public live viewer (SSR)
├── open/                     # Drag-drop .lpdf viewer
└── api/
    ├── doc/[id]/             # GET doc content (public, for .lpdf sync)
    ├── doc/[id]/view/        # POST view event
    ├── doc/[id]/versions/    # GET version history
    └── generate/[id]/        # GET download .lpdf file

components/
├── editor/                   # TipTap editor + toolbar + sidebar
├── dashboard/                # Doc card, stats, sidebar nav
└── viewer/                   # Public LPDF viewer component

lib/
├── supabase/                 # Browser + server Supabase clients
├── lpdf/generate.ts          # Builds .lpdf HTML snapshot
└── utils.ts                  # Helpers, formatters, constants
```

## How .lpdf files work

1. User writes content in the TipTap editor
2. Clicking **Download .lpdf** calls `/api/generate/[id]`
3. The API returns an HTML file with:
   - PDF-viewer-style dark toolbar (sticky)
   - White A4 page with paper shadow
   - Embedded JS that fetches `/api/doc/[id]` on open
   - If the server has a newer version, the content updates live
4. The file saves as `title.lpdf.html`
5. Recipients open it in any browser — no extension needed

## PWA

The app installs as a PWA on desktop and mobile. Service worker caches:
- `/api/doc/[id]` with `StaleWhileRevalidate` (always fast, background updates)
- Next.js static assets with `CacheFirst`

## Deployment

Deploy to Vercel:
```bash
npx vercel
```

Set environment variables in Vercel dashboard matching `.env.local.example`.

For production, update `NEXT_PUBLIC_APP_URL` to your real domain so `.lpdf` files sync to the right endpoint.
# lpdf
