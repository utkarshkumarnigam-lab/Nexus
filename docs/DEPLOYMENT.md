# NEXUS Deployment Guide

## Frontend — Vercel (Recommended)

### Prerequisites
- GitHub account with the NEXUS repository pushed
- Vercel account (free tier sufficient)

### Step-by-step

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "feat: initial NEXUS release"
   git remote add origin https://github.com/YOUR_USERNAME/nexus.git
   git push -u origin main
   ```

2. **Import on Vercel:**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Click **Import Git Repository**
   - Select the `nexus` repository

3. **Configure build settings:**
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`

4. **Environment variables (optional):**
   | Variable | Value | When needed |
   |---|---|---|
   | `VITE_API_BASE_URL` | `https://your-backend.onrender.com` | If backend is deployed |

5. **Deploy:** Click **Deploy**. Vercel will auto-detect Vite and configure correctly.

6. **SPA routing:** The included `vercel.json` configures the rewrite rule:
   ```json
   { "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }] }
   ```
   This ensures `/projects`, `/kanban`, etc. work after a hard refresh.

7. **Verify routes after deploy:**
   - Open `https://your-app.vercel.app`
   - Navigate to `/projects` and refresh — should NOT 404
   - Navigate to `/ai` — should load (shows mock mode if no backend)

---

## Backend — Render (Recommended for Free Tier)

### Prerequisites
- Render account
- `backend/` directory committed to GitHub

### Step-by-step

1. **Go to** [render.com](https://render.com) → **New Web Service**
2. **Connect your GitHub repository**
3. **Configure:**
   - Root directory: `backend`
   - Runtime: **Python 3**
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

4. **Environment variables:**
   | Variable | Value |
   |---|---|
   | `GEMINI_API_KEY` | Your Gemini API key from Google AI Studio |
   | `NEXUS_API_SECRET` | Random hex (optional, for production auth) |
   | `ALLOWED_ORIGINS` | `https://your-nexus.vercel.app` |

5. **Deploy** — Render will start the FastAPI server.

6. **Health check:** Visit `https://your-backend.onrender.com/api/health`
   ```json
   { "status": "ok", "ai_enabled": true, "model": "gemini-2.0-flash" }
   ```

7. **Connect frontend to backend:** In Vercel, set:
   ```
   VITE_API_BASE_URL=https://your-backend.onrender.com
   ```
   Redeploy the frontend.

---

## Alternative Backend Hosts

### Railway
```bash
# railway.toml
[build]
builder = "nixpacks"

[deploy]
startCommand = "uvicorn main:app --host 0.0.0.0 --port $PORT"
```

### Fly.io
```bash
# From backend/ directory
fly launch
fly secrets set GEMINI_API_KEY=your_key
fly deploy
```

### DigitalOcean App Platform
- Select Python runtime
- Root directory: `backend`
- Run command: `uvicorn main:app --host 0.0.0.0 --port $PORT`

---

## Production Checklist

### Before deploying frontend:
- [ ] `npm run build` succeeds locally
- [ ] `tsc --noEmit` passes with 0 errors
- [ ] `npm test` passes (52/52)
- [ ] `vercel.json` is committed
- [ ] No secrets in source code
- [ ] `.gitignore` includes `.env`, `dist/`, `node_modules/`

### Before deploying backend:
- [ ] `GEMINI_API_KEY` set in host environment
- [ ] `ALLOWED_ORIGINS` set to frontend URL
- [ ] `NEXUS_API_SECRET` set (optional but recommended)
- [ ] `backend/.env` NOT committed (verify `.gitignore`)
- [ ] Health endpoint returns 200

### Post-deploy smoke test:
1. Open deployed frontend URL
2. Dashboard loads with data ✓
3. Create a project — appears in list ✓
4. Create a task — appears in Kanban ✓
5. Drag task between columns — status updates ✓
6. Visit `/api/health` on backend — `ai_enabled: true` ✓
7. Send a message in AI chat — streams a response ✓
8. Hard refresh on `/projects` — no 404 ✓

---

## Environment Variable Reference

### Frontend (`.env.local` for local dev)
```env
# API base URL — leave blank in dev (Vite proxy handles /api)
# Set in production to your deployed backend URL
VITE_API_BASE_URL=
```

### Backend (`backend/.env`)
```env
GEMINI_API_KEY=your_key_here
NEXUS_API_SECRET=                      # Leave blank for local dev
PORT=8000
ALLOWED_ORIGINS=http://localhost:5173
```

---

## Note on Database

NEXUS currently uses localStorage. For a production multi-user deployment, you would need to:

1. Add PostgreSQL (Supabase, Neon, or Railway Postgres)
2. Add authentication (Supabase Auth or NextAuth)
3. Replace Zustand `persist` with API calls for mutations
4. Add a migration tool (Alembic for SQLAlchemy, or Prisma for a Node.js BFF)

The current architecture is intentional for a portfolio/demo — zero infrastructure cost, fully functional without cloud services.
