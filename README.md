# SmartBookmark

A real-time bookmark manager built with Next.js, Supabase, and Tailwind CSS.

🔗 **Live URL:** https://your-app-name.vercel.app  
📦 **GitHub:** https://github.com/your-username/smart-bookmark

---

## What is this?

SmartBookmark lets you save, organize, and access your favorite links from anywhere. Every bookmark is private to your account and syncs in real-time across all your open tabs — no page refresh needed.

---

## Features

- 🔒 Google OAuth — no email/password needed
- 🔖 Add bookmarks with a title and URL instantly
- ⚡ Real-time sync across tabs using Supabase Realtime
- 🗑️ Delete bookmarks with a confirmation popup
- 👤 Private bookmarks — users can only see their own
- 🚀 Deployed on Vercel

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 14 (App Router) | Frontend framework |
| Supabase Auth | Google OAuth authentication |
| Supabase Database | PostgreSQL bookmark storage |
| Supabase Realtime | Live updates across tabs |
| Tailwind CSS | Styling |
| Vercel | Deployment |

---

## Project Structure
```
src/
  app/
    page.js               → Landing page
    login/
      page.js             → Google sign in page
    dashboard/
      page.js             → Bookmark manager (protected)
    auth/
      callback/
        route.js          → OAuth callback handler
      error/
        page.js           → Auth error page
  lib/
    supabase.js           → Browser Supabase client
    supabase-server.js    → Server Supabase client
middleware.js             → Protects routes, refreshes session
```

---

## Problems Faced & How I Solved Them

### 1. Emojis showing as garbled text (`ðŸ"–` instead of 🔖)
**Problem:** Emoji characters were rendering as corrupted text in the UI.  
**Solution:** This was a file encoding issue. Rewrote the affected files cleanly making sure the editor saved them as UTF-8. Replaced emoji strings directly in JSX instead of inside data arrays.

---

### 2. Realtime DELETE not syncing across tabs
**Problem:** When deleting a bookmark in one tab, it disappeared in that tab but stayed visible in other open tabs until a manual refresh.  
**Solution:** Two fixes were needed:
- Ran `ALTER TABLE bookmarks REPLICA IDENTITY FULL` in Supabase SQL Editor — this tells Supabase to include the full row data (including `id`) in DELETE broadcast events. Without this, `payload.old` comes back empty.
- Split the Realtime subscription into separate `.on()` listeners for `INSERT` and `DELETE` instead of using `event: '*'`, and removed the `filter` from the DELETE listener since it was silently dropping events.

---

### 3. Logout in one tab not reflecting in other tabs
**Problem:** Logging out in Tab 1 cleared the session cookies but Tab 2 still showed the dashboard with the user's data because it had the user in React state and no way of knowing auth changed.  
**Solution:** Added `supabase.auth.onAuthStateChange()` listener in the dashboard. This fires across all tabs whenever auth state changes — when `SIGNED_OUT` event is received in any tab, it automatically redirects to the login page.

---

### 4. `next/image` hostname not configured error
**Problem:** Using Next.js `<Image />` component with Google profile picture URLs threw a runtime error because `lh3.googleusercontent.com` was not whitelisted.  
**Solution:** Added the hostname to `next.config.mjs` under `images.remotePatterns`. Also kept favicon images as plain `<img>` tags with an eslint-disable comment since they are tiny dynamic external URLs that don't benefit from Next.js image optimization.

---

### 5. `next.config.mjs` vs `next.config.js` module syntax error
**Problem:** Used `module.exports` syntax in a `.mjs` file which threw `ReferenceError: module is not defined in ES module scope`.  
**Solution:** The project was scaffolded with `.mjs` extension which uses ES Module syntax. Changed `module.exports = nextConfig` to `export default nextConfig`.

---

### 6. Home and login pages showing briefly before redirecting logged-in users
**Problem:** When a logged-in user visited `/` or `/login`, the page would flash before the auth check completed and redirected them to `/dashboard`.  
**Solution:** Added a `checking` state that shows a loading spinner while the auth check runs. Only renders the actual page content once we confirm the user is not logged in.

---

### 7. Bookmark title readability
**Problem:** Bookmark titles were small and hard to read in the list.  
**Solution:** Updated title text from `font-medium text-sm` to `font-semibold text-base` with `leading-snug` for better visual hierarchy between the title and the URL below it.

---

## Local Setup

1. Clone the repo:
```bash
git clone https://github.com/your-username/smart-bookmark.git
cd smart-bookmark
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env.local` in the root:
```bash
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

4. Run the dev server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000)

---

## Supabase Setup

Run these in Supabase SQL Editor:
```sql
-- Create bookmarks table
create table bookmarks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  url text not null,
  title text not null,
  created_at timestamp with time zone default timezone('utc', now()) not null
);

-- Enable Row Level Security
alter table bookmarks enable row level security;

-- RLS Policies
create policy "Users can view own bookmarks"
  on bookmarks for select using (auth.uid() = user_id);

create policy "Users can insert own bookmarks"
  on bookmarks for insert with check (auth.uid() = user_id);

create policy "Users can delete own bookmarks"
  on bookmarks for delete using (auth.uid() = user_id);

-- Enable Realtime
alter publication supabase_realtime add table bookmarks;

-- Enable full row data on delete events
alter table bookmarks replica identity full;
```