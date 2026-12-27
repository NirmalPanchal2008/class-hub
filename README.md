# ClassDesk

**ClassDesk** is a fast, offline-first Progressive Web App (PWA) built to centralize daily timetables, official announcements, and subject-wise study materials for a college division — with zero student login friction.

🔗 **Live Demo:** `[Paste your Vercel URL here]`

---

## The Problem
College class WhatsApp groups get noisy fast: study PDFs get buried under hundreds of messages, students constantly ask for room numbers and batch timings, and static timetable PDFs never reflect last-minute cancellations, room swaps, or working Saturdays.

## Key Features

### For Students (Zero Login)
- **Dual Batch Filtering:** Pick your Lab batch (`A12–D12`) and Tutorial batch (`P12–R12`) once — saved locally so you only see common lectures, your lab, and your tutorial.
- **Dynamic Daily Timetable:** Automatically merges the base weekly schedule with date-specific overrides (cancellations, room changes, subject swaps, extra classes) and working-Saturday day-order swaps.
- **Live Class Indicator:** Highlights the currently running lecture or lab in real time.
- **Subject-Wise Study Hub:** Notes, lab manuals, PYQs, assignments, and syllabi organized by semester and subject, with pinned **Exam Essentials** and instant global search.
- **Offline-First PWA:** Installable on Android and iOS home screens. Uses a custom Service Worker and `localStorage` caching so schedules and updates remain accessible even in Airplane Mode.

### For Class Representatives (`/admin`)
- **Protected Admin Dashboard:** Email/password authentication backed by Supabase Auth and PostgreSQL Row-Level Security (RLS).
- **One-Tap Overrides & Day Swaps:** Cancel a single lecture, shift a room, add an extra class, or apply a working-Saturday day swap without touching the base timetable.
- **Hybrid Resource Uploads:** Upload PDFs directly to Supabase Storage or attach external links (Google Drive, YouTube, etc.).
- **WhatsApp Bridge:** One-tap **Copy for WhatsApp** button generates formatted messages with deep links back to the app.

---

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage, Row-Level Security)
- **Offline / PWA:** Web App Manifest (`app/manifest.ts`), Custom Service Worker (`public/sw.js`), `localStorage` SWR-style cache
- **Deployment:** Vercel

---

## Project Structure
```text
app/
├── page.tsx                 # Today's schedule & pinned updates
├── timetable/page.tsx       # Mon–Sat interactive timetable
├── resources/               # Subject grid, global search & [id] detail view
├── announcements/page.tsx   # Tag & batch-filtered updates feed
├── admin/page.tsx           # Protected CR dashboard
└── manifest.ts              # PWA manifest
components/
├── BatchContext.tsx         # Persistent dual lab/tutorial batch state
├── BottomNav.tsx            # Mobile-first navigation bar
├── PwaRegister.tsx          # Service Worker registration
├── WhatsAppCopyButton.tsx   # Formatted clipboard sharing
└── admin/                   # Timetable setup & override managers
lib/
├── supabase.ts              # Supabase client & database types
├── timetableResolver.ts     # Runtime schedule + override merge engine
└── offlineCache.ts          # Network-first localStorage fallback helper
public/
└── sw.js                    # Custom offline Service Worker
```

---

## Running Locally

1. Clone the repository:
   ```bash
   git clone [https://github.com/NirmalPanchal2008/class-hub.git](https://github.com/NirmalPanchal2008/class-hub.git)
   cd class-hub
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env.local` file in the root directory:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```
