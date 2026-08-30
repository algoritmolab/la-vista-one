# La Vista One

A small web app used as the capstone for the Claude course.
Sign-in is handled by Supabase; the app is built with React and Vite.

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env` and add your Supabase URL and anon key.
3. `npm run dev`

## Structure
- `src/App.jsx` — routes and session handling
- `src/components/Header.jsx` — the app header, nav, and sign-out
- `src/pages/Login.jsx` — the sign-in form
- `src/pages/Dashboard.jsx` — the signed-in landing page
- `src/pages/Saved.jsx` — saved views, also behind the auth guard
- `src/lib/supabase.js` — the Supabase client
