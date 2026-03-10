# AI Bootcamp Tracker 🚀

A gamified day-by-day progress tracking app for coding bootcamp students and trainers.

Built with **React + Vite + Tailwind CSS** and backed by **Supabase** (free, multi-user, real-time database).

---

## Features

- **Admin Panel** — Trainer's personal 50-day AI learning journey with XP, notes per day, and phase tracking
- **3 Student Courses** — 10th Standard, Intermediate (11th/12th), B.Tech AI Bootcamp (15 days each)
- **Multi-user login** — Username + Date of Birth + Password (auto-register on first visit)
- **Leaderboard** — Live XP ranking per course
- **Badges** — Unlocked automatically and by trainers
- **XP system** — Earn points for completing days and bonus actions

---

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/VamsiChapa/ai-bootcamp-tracker.git
cd ai-bootcamp-tracker
npm install
```

### 2. Set up Supabase (free)

1. Create a free account at [supabase.com](https://supabase.com)
2. Create a new project
3. Go to **SQL Editor** → paste and run `supabase_schema.sql`
4. Go to **Settings → API** → copy your Project URL and anon key

### 3. Configure environment

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key-here
```

### 4. Run locally

```bash
npm run dev
```

---

## Deploy to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **New Project** → import this repo
3. Add environment variables in Vercel dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy — Vercel auto-detects Vite and builds correctly

The included `vercel.json` handles SPA routing automatically.

---

## Deploy to Netlify

1. Push this repo to GitHub
2. Go to [netlify.com](https://netlify.com) → **Add new site** → import from GitHub
3. Build command: `npm run build` | Publish directory: `dist`
4. Add environment variables in Netlify dashboard
5. Deploy

---

## Admin Access

- Click **Admin** on the home screen
- Password: `trainer2025`
- Change password in `src/pages/Home.jsx` line with `ADMIN_PASSWORD`

---

## Tech Stack

| Layer | Tool |
|---|---|
| Frontend | React 18 + Vite 5 |
| Styling | Tailwind CSS 3 |
| Database | Supabase (PostgreSQL) |
| Deployment | Vercel / Netlify |

---

## Project Structure

```
src/
├── data/
│   └── courseData.js        # All course content (days, XP actions, badges)
├── lib/
│   └── supabase.js          # Supabase client
├── utils/
│   └── storage.js           # All DB operations (async)
├── pages/
│   ├── Home.jsx             # Course selection + admin login
│   ├── AdminDashboard.jsx   # Trainer journey + student management
│   ├── CourseLogin.jsx      # Student login/register flow
│   └── StudentDashboard.jsx # Student progress, XP, badges, leaderboard
└── components/
    ├── XPBar.jsx
    └── Badge.jsx
supabase_schema.sql           # Run this once in Supabase SQL Editor
```
