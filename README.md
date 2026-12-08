# Student Task & Streak Tracker

A calm, low-glare **Spatial UI** productivity web app built for students to manage **Daily**, **Weekly**, and **Monthly** tasks, earn credits, and build consistent study streaks backed by **Supabase**.

---

## Key Features

- **Cadence-Based Task Management:** Organize tasks into **Daily** (`+10` credits), **Weekly** (`+30` credits), and **Monthly** (`+75` credits) tabs with instant add, edit, complete, and delete actions.
- **75% Daily Streak Engine:** Completing **75% or more** of your daily tasks marks the day as **Goal Met** and increments your streak. Missing the 75% threshold resets the active streak to `0`.
- **Interactive Tracking Calendar:** Monthly calendar color-coded by daily status (**Warm Sunset Peach** for Goal Met, **Powder Blue** for partial progress). Click any date to inspect completed tasks, completion percentage, and credits earned.
- **Google (Gmail) Authentication:** Secure one-click sign-in via Supabase Google OAuth, with all tasks, credits, and streak logs isolated per user via Row Level Security (RLS).
- **Responsive Across Devices:** Adaptive layouts for **laptop** (`1024px+`), **tablet** (`768px–1023px`), and **mobile** (`<768px` with bottom navigation and `44px+` touch targets).

---

## Design System (Spatial UI)

Designed for long study sessions with soft contrast and zero harsh black glare:

| Role | Color | Hex |
| :--- | :--- | :--- |
| App Canvas | Soft Lavender White | `#F5F3FA` |
| Primary Accent & Tabs | Powder Blue | `#A9C8E2` |
| Streak & 75% Goal Highlight | Warm Sunset Peach | `#F9CBB2` |
| Primary Typography | Deep Slate Charcoal | `#232936` |
| Secondary Text | Muted Slate | `#525D70` |

- **Surfaces:** Translucent frost-white cards (`rgba(255, 255, 255, 0.78)`) with `backdrop-filter: blur(12px)` and hairline borders.
- **Motion:** Subtle Framer Motion transitions (card entrance float, spring checkmark, numeric credit roll-up, and a soft peach glow pulse when crossing 75%).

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