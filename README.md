# Student Task & Streak Tracker

A responsive student productivity app for **Daily**, **Weekly**, and **Monthly** tasks, focus sessions, earned credits, and consistent study streaks backed by **Supabase**.

---

## Key Features

- **Cadence-Based Task Management:** Organize tasks into **Daily** (`+10` credits), **Weekly** (`+30` credits), and **Monthly** (`+75` credits) tabs with instant add, edit, complete, and delete actions.
- **75% Daily Streak Engine:** Completing **75% or more** of your daily tasks marks the day as **Goal Met** and increments your streak. Missing the 75% threshold resets the active streak to `0`.
- **Interactive Tracking Calendar:** Monthly calendar distinguishes goal-met, partial, and inactive days using the dark theme's restrained Cherry Red and Smoke Grey indicators. Click any date to inspect completed tasks, completion percentage, and credits earned.
- **Focus Stopwatch:** Full-screen precision stopwatch and 25/50-minute focus timer with keyboard controls and lap splits. Timer sessions run entirely in the browser.
- **Live Local Clock:** Header watch shows the local time, date, and time-of-day progress.
- **Motivational Quotes:** A locally bundled collection rotates daily and can be cycled manually; no quote API is used.
- **Professional Daylight Identity:** Shared inline SVG logo and matching favicon.
- **Google (Gmail) Authentication:** Secure one-click sign-in via Supabase Google OAuth, with all tasks, credits, and streak logs isolated per user via Row Level Security (RLS).
- **Responsive Across Devices:** Adaptive layouts for **laptop** (`1024px+`), **tablet** (`768px–1023px`), and **mobile** (`<768px` with bottom navigation and `44px+` touch targets).

---

## Design System (Dark Soft UI)

The app uses a matte-black neumorphic surface system with soft raised/inset shadows, restrained Cherry Red accents, and Smoke Grey typography:

| Role | Color | Hex |
| :--- | :--- | :--- |
| App Canvas | Jet Black | `#0B0B0C` |
| Elevated Surface | Graphite | `#151517` |
| Secondary Surface | Graphite | `#1C1C1F` |
| Primary Accent | Cherry Red | `#C8102E` |
| Primary Typography | Soft White | `#F5F5F5` |
| Secondary Text | Smoke Grey | `#8A8D93` |

- **Surfaces:** Raised and recessed dark controls use consistent, soft dual shadows rather than hard borders.
- **Motion:** Framer Motion handles subtle card entrances and quote transitions; stopwatch timing uses `performance.now()` and `requestAnimationFrame`.
- **Client-only additions:** Stopwatch, local clock, and quote rotation do not read or write Supabase data.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Animations & Icons:** Framer Motion, Lucide React
- **Backend & Auth:** Supabase (PostgreSQL, Row Level Security, Google OAuth)

---

## Getting Started

### 1. Prerequisites
- Node.js `18+` and `npm`
- A [Supabase](https://supabase.com/) project with:
  - **Data API**, **Automatic API access**, and **Automatic RLS** enabled
  - **Google OAuth** enabled under **Authentication → Providers → Google**

### 2. Clone & Install
```bash
git clone <your-repo-url>
cd <your-project-folder>
npm install